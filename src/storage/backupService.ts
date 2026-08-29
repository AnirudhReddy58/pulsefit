// Note: expo-file-system's default export was rewritten around a File/Directory
// class API in SDK 54+. The plain path-string functions we want here
// (cacheDirectory, writeAsStringAsync, readAsStringAsync) still exist, just
// moved under the /legacy entry point.
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from './keys';
import { ProgressPhoto } from '../types';
import { rescheduleFromStoredSettings } from '../services/notifications';

// Manual, on-device backup/restore. There's no account and no server, so
// there's no automatic cloud backup either -- that's the whole point of the
// app. What this gives the user instead is a JSON file they export through
// the share sheet (save to Files, AirDrop it, drop it in Drive, whatever)
// and can later hand back to importBackup() to restore. It's on them to
// actually keep a copy somewhere; we just make taking one painless.

const BACKUP_APP_ID = 'pulsefit';

// v1 was AsyncStorage values only. v2 additionally embeds the progress photo
// files themselves, because the v1 file was quietly broken for them: the
// photo records live in AsyncStorage but hold an absolute path to a JPG in
// this install's document directory, so restoring a v1 backup on a new phone
// produced a gallery full of records pointing at files that were never
// copied across. Photos are the one thing in here a user cannot recreate.
const BACKUP_VERSION = 2;

// Same location progressPhotosRepo copies incoming photos to. Deliberately
// re-declared rather than imported: this module only needs the path, and
// pulling in the repo would drag its whole read/write surface along with it.
const PHOTOS_DIR = `${FileSystem.documentDirectory}progress_photos/`;

// Keys deliberately left out of a backup:
// - activeWorkout: transient in-progress state, meaningless once restored
//   into a different session (and possibly a different day).
// - exerciseCache / exerciseCacheMeta: just a local cache of the wger
//   exercise database, cheap to re-download, not worth the file size.
const EXCLUDED_KEYS: string[] = [
  STORAGE_KEYS.activeWorkout,
  STORAGE_KEYS.exerciseCache,
  STORAGE_KEYS.exerciseCacheMeta,
];

const BACKUP_KEYS: string[] = Object.values(STORAGE_KEYS).filter((key) => !EXCLUDED_KEYS.includes(key));

// One progress photo, carried inline. The metadata is duplicated from the
// AsyncStorage record so an entry is self-describing; `uri` deliberately is
// not, since the old device's path means nothing on the new one.
interface BackupPhoto {
  id: string;
  date: string;
  createdAt: string;
  base64: string;
}

interface BackupPayload {
  exportedAt: string;
  app: string;
  version: number;
  data: Record<string, string | null>;
  photos?: BackupPhoto[];
}

/** Reads the photo index out of a raw AsyncStorage value, tolerating junk. */
function parsePhotoRecords(raw: string | null | undefined): ProgressPhoto[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is ProgressPhoto => !!p && typeof p.id === 'string' && typeof p.uri === 'string'
    );
  } catch (err) {
    console.warn('[backup] progress photo index is unreadable, skipping photos', err);
    return [];
  }
}

async function ensurePhotosDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(PHOTOS_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(PHOTOS_DIR, { intermediates: true });
  }
}

/**
 * Reads each stored progress photo off disk and inlines it as base64.
 *
 * Size trade-off, taken knowingly: base64 inflates every image by roughly a
 * third, so someone with a long photo history ends up with a backup file of
 * tens of megabytes rather than a few kilobytes of JSON. That is the price
 * of the file being self-contained -- one artifact the user can move to a new
 * phone and restore in full. A backup that is small because it silently
 * omits the photos is not a cheaper backup, it's a broken one.
 */
async function collectPhotos(indexRaw: string | null): Promise<BackupPhoto[]> {
  const photos: BackupPhoto[] = [];

  for (const record of parsePhotoRecords(indexRaw)) {
    try {
      const base64 = await FileSystem.readAsStringAsync(record.uri, { encoding: 'base64' });
      photos.push({ id: record.id, date: record.date, createdAt: record.createdAt, base64 });
    } catch (err) {
      // The file is gone, or unreadable. Skip it and keep going: losing the
      // rest of someone's history because one JPG was deleted out from under
      // the index would be a far worse outcome than a backup missing a photo.
      console.warn('[backup] could not read progress photo, leaving it out', record.uri, err);
    }
  }

  return photos;
}

export async function exportBackup(): Promise<{ success: boolean; error?: string }> {
  try {
    const payload: BackupPayload = {
      exportedAt: new Date().toISOString(),
      app: BACKUP_APP_ID,
      version: BACKUP_VERSION,
      data: {},
    };

    for (const key of BACKUP_KEYS) {
      // Raw strings straight from AsyncStorage -- no parse/re-stringify --
      // so the export is a lossless mirror of what's actually on disk.
      payload.data[key] = await AsyncStorage.getItem(key);
    }

    payload.photos = await collectPhotos(payload.data[STORAGE_KEYS.progressPhotos]);

    const fileUri = `${FileSystem.cacheDirectory}pulsefit-backup-${Date.now()}.json`;
    await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(payload, null, 2));

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/json',
        dialogTitle: 'Save your PulseFit backup',
      });
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message ?? 'Export failed' };
  }
}

/**
 * Writes the embedded photos back to this device and rebuilds the index.
 *
 * Everything is keyed off what actually landed on disk here. A record whose
 * bytes didn't make it into the file (a v1 backup, or a photo that was
 * unreadable at export time) is dropped rather than restored, because a
 * record pointing at a path that doesn't exist on this phone shows up as a
 * permanently broken thumbnail the user can't fix -- an absent photo is at
 * least honest about what was lost.
 */
async function restorePhotos(photos: unknown): Promise<void> {
  const entries = Array.isArray(photos) ? (photos as BackupPhoto[]) : [];
  const index = parsePhotoRecords(await AsyncStorage.getItem(STORAGE_KEYS.progressPhotos));

  if (entries.length === 0) {
    // No bytes in the file, so nothing the index describes can exist here.
    if (index.length > 0) {
      await AsyncStorage.setItem(STORAGE_KEYS.progressPhotos, JSON.stringify([]));
    }
    return;
  }

  await ensurePhotosDir();
  const byId = new Map(index.map((record) => [record.id, record]));
  const restored: ProgressPhoto[] = [];

  for (const entry of entries) {
    if (!entry || typeof entry.id !== 'string' || typeof entry.base64 !== 'string') continue;

    const uri = `${PHOTOS_DIR}${entry.id}.jpg`;
    try {
      await FileSystem.writeAsStringAsync(uri, entry.base64, { encoding: 'base64' });
    } catch (err) {
      // Corrupt base64, or no room on the device. Same rule as above: skip
      // the entry entirely so nothing points at a file we failed to write.
      console.warn('[backup] could not restore progress photo', entry.id, err);
      continue;
    }

    const record = byId.get(entry.id);
    restored.push({
      id: entry.id,
      // Prefer the index's metadata when it's there; the inlined copy is the
      // fallback for a file whose index and photo list drifted apart.
      date: record?.date ?? entry.date,
      uri,
      createdAt: record?.createdAt ?? entry.createdAt,
    });
  }

  await AsyncStorage.setItem(STORAGE_KEYS.progressPhotos, JSON.stringify(restored));
}

export async function importBackup(): Promise<{ success: boolean; error?: string; restoredKeys?: number }> {
  try {
    const picked = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true,
    });

    // Caller can check for this exact string to skip showing an error alert
    // on a plain user-initiated cancel -- it's not a failure.
    if (picked.canceled) {
      return { success: false, error: 'canceled' };
    }

    const fileUri = picked.assets[0].uri;
    const raw = await FileSystem.readAsStringAsync(fileUri);
    const payload = JSON.parse(raw);

    if (!payload || payload.app !== BACKUP_APP_ID || !payload.data || typeof payload.data !== 'object') {
      return { success: false, error: 'This file doesn\'t look like a PulseFit backup.' };
    }

    // Whitelist against the keys we actually know about -- a hand-edited or
    // malicious file shouldn't be able to write arbitrary AsyncStorage keys.
    const validKeys = new Set<string>(Object.values(STORAGE_KEYS));

    // Clear first, so restore genuinely replaces rather than merges.
    //
    // Skipping this is subtly wrong: a key that held nothing at export time
    // is null in the file and gets skipped on the way back in, leaving
    // whatever this device already had. The user is told their data will be
    // overwritten, then ends up with a silent blend of two phones. Only
    // PulseFit's own keys are touched -- AsyncStorage.clear() would take any
    // other library's data with it.
    for (const key of BACKUP_KEYS) {
      await AsyncStorage.removeItem(key);
    }

    let restoredKeys = 0;
    for (const [key, value] of Object.entries(payload.data)) {
      if (!validKeys.has(key)) continue;
      if (value === null) continue; // nothing was stored for this key at export time
      await AsyncStorage.setItem(key, value as string);
      restoredKeys += 1;
    }

    // Photos come after the storage values, since the index we're rewriting
    // is one of them. Driven off the presence of the array rather than the
    // version number, so a v1 file and a v2 file that lost its photos on the
    // way here are handled by the same path.
    await restorePhotos(payload.photos);

    // Reminder settings are back in storage, but the notifications they
    // describe were scheduled on the old device and don't exist on this one.
    await rescheduleFromStoredSettings();

    return { success: true, restoredKeys };
  } catch (err: any) {
    return { success: false, error: err?.message ?? 'Import failed' };
  }
}
