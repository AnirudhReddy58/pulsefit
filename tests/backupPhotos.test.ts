import AsyncStorage from '../tests/mocks/asyncStorage';
import * as MockFS from '../tests/mocks/expoFileSystem';
import * as MockSharing from '../tests/mocks/expoSharing';
import * as MockPicker from '../tests/mocks/expoDocumentPicker';
import * as MockNotifications from '../tests/mocks/expoNotifications';

import { exportBackup, importBackup } from '../src/storage/backupService';
import { STORAGE_KEYS } from '../src/storage/keys';
import { addWeightLog } from '../src/storage/weightRepo';
import { ProgressPhoto } from '../src/types';

// The photos are the part of a PulseFit backup that can't be re-derived from
// anything else: a food log can be re-entered, a photo of yourself in March
// cannot. These tests exist to keep the export honest about carrying them --
// and, just as importantly, to keep a restore from leaving records pointing
// at files that only ever existed on the phone the backup came from.

const PHOTOS_DIR = `${MockFS.documentDirectory}progress_photos/`;

let warnSpy: jest.SpyInstance;

beforeEach(() => {
  AsyncStorage.__reset();
  MockFS.__reset();
  MockSharing.__reset();
  MockPicker.__reset();
  MockNotifications.__reset();
  warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  warnSpy.mockRestore();
});

/**
 * Builds a photo the way progressPhotosRepo would have: a JPG already sitting
 * in the document directory under a filename unrelated to the record's id,
 * which is what makes "the restored uri is a new local path" a real check.
 */
function photoOnDisk(n: number, date: string): { record: ProgressPhoto; bytes: string } {
  return {
    record: {
      id: `photo-${n}`,
      date,
      uri: `${PHOTOS_DIR}capture-${n}-abc${n}.jpg`,
      createdAt: `${date}T08:0${n}:00.000Z`,
    },
    bytes: `pretend-jpeg-bytes-${n}`,
  };
}

/** Writes the index to storage; only the photos flagged `onDisk` get a file. */
async function seedPhotos(photos: { record: ProgressPhoto; bytes: string }[], onDisk = photos) {
  for (const photo of onDisk) {
    MockFS.__seedFile(photo.record.uri, photo.bytes);
  }
  await AsyncStorage.setItem(
    STORAGE_KEYS.progressPhotos,
    JSON.stringify(photos.map((p) => p.record))
  );
}

function backupUri(): string {
  const uri = [...MockFS.__files().keys()].find((k) => k.startsWith(`${MockFS.cacheDirectory}pulsefit-backup-`));
  if (!uri) throw new Error('exportBackup() wrote no backup file');
  return uri;
}

function exportedPayload(): any {
  return JSON.parse(MockFS.__files().get(backupUri()) as string);
}

function decode(base64: string): string {
  return Buffer.from(base64, 'base64').toString('utf8');
}

/**
 * Simulates handing the backup file to a fresh install: storage and the whole
 * filesystem go away, and only the JSON text survives the trip.
 */
async function restoreOnNewDevice(contents: string) {
  AsyncStorage.__reset();
  MockFS.__reset();
  const uri = `${MockFS.cacheDirectory}handed-over.json`;
  await MockFS.writeAsStringAsync(uri, contents);
  MockPicker.__setNextResult({ canceled: false, assets: [{ uri }] });
  return importBackup();
}

async function storedPhotos(): Promise<ProgressPhoto[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.progressPhotos);
  if (!raw) return [];
  return JSON.parse(raw) as ProgressPhoto[];
}

/** The invariant the whole feature exists to protect. */
async function expectNoDanglingRecords() {
  for (const photo of await storedPhotos()) {
    const info = await MockFS.getInfoAsync(photo.uri);
    expect(info.exists).toBe(true);
  }
}

function importedPayloadFor(payload: any) {
  return async () => {
    const uri = `${MockFS.cacheDirectory}handed-over.json`;
    await MockFS.writeAsStringAsync(uri, JSON.stringify(payload));
    MockPicker.__setNextResult({ canceled: false, assets: [{ uri }] });
    return importBackup();
  };
}

describe('exporting progress photos', () => {
  it('embeds the bytes of every stored photo', async () => {
    const one = photoOnDisk(1, '2026-03-01');
    const two = photoOnDisk(2, '2026-04-01');
    await seedPhotos([one, two]);

    expect((await exportBackup()).success).toBe(true);

    const payload = exportedPayload();
    expect(payload.version).toBe(2);
    expect(payload.photos).toHaveLength(2);
    expect(payload.photos.map((p: any) => p.id)).toEqual(['photo-1', 'photo-2']);
    expect(decode(payload.photos[0].base64)).toBe(one.bytes);
    expect(decode(payload.photos[1].base64)).toBe(two.bytes);
    // Metadata travels with the bytes, but the old device's path does not.
    expect(payload.photos[0].date).toBe('2026-03-01');
    expect(payload.photos[0].createdAt).toBe(one.record.createdAt);
    expect(payload.photos[0].uri).toBeUndefined();
  });

  it('keeps the index itself a byte-for-byte mirror of storage', async () => {
    const one = photoOnDisk(1, '2026-03-01');
    await seedPhotos([one]);
    const before = await AsyncStorage.getItem(STORAGE_KEYS.progressPhotos);

    await exportBackup();
    expect(exportedPayload().data[STORAGE_KEYS.progressPhotos]).toBe(before);
  });

  it('skips one unreadable photo instead of losing the whole export', async () => {
    const one = photoOnDisk(1, '2026-03-01');
    const missing = photoOnDisk(2, '2026-04-01');
    const three = photoOnDisk(3, '2026-05-01');
    // The middle photo was deleted out from under the index -- by the OS
    // reclaiming space, or a half-finished delete.
    await seedPhotos([one, missing, three], [one, three]);
    await addWeightLog('2026-05-01', 79);

    const result = await exportBackup();
    expect(result.success).toBe(true);

    const payload = exportedPayload();
    expect(payload.photos.map((p: any) => p.id)).toEqual(['photo-1', 'photo-3']);
    expect(decode(payload.photos[1].base64)).toBe(three.bytes);
    // ...and nothing else in the backup was collateral damage.
    expect(payload.data[STORAGE_KEYS.weightLogs]).toBe(await AsyncStorage.getItem(STORAGE_KEYS.weightLogs));
    expect(warnSpy).toHaveBeenCalled();
  });

  it('exports an empty photo list for an app that never took one', async () => {
    await addWeightLog('2026-05-01', 79);
    expect((await exportBackup()).success).toBe(true);
    expect(exportedPayload().photos).toEqual([]);
    // Only the backup file itself was written -- no stray photo copies.
    expect(MockFS.__files().size).toBe(1);
  });

  it('does not fall over when the photo index is corrupt', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.progressPhotos, '{not an array');
    const result = await exportBackup();
    expect(result.success).toBe(true);
    expect(exportedPayload().photos).toEqual([]);
  });
});

describe('restoring progress photos onto another device', () => {
  it('brings the images back as real files with new local paths', async () => {
    const one = photoOnDisk(1, '2026-03-01');
    const two = photoOnDisk(2, '2026-04-01');
    await seedPhotos([one, two]);
    await exportBackup();
    const contents = MockFS.__files().get(backupUri()) as string;

    const result = await restoreOnNewDevice(contents);
    expect(result.success).toBe(true);
    expect(result.restoredKeys).toBeGreaterThan(0);

    const restored = await storedPhotos();
    expect(restored).toHaveLength(2);
    await expectNoDanglingRecords();

    for (const original of [one, two]) {
      const record = restored.find((p) => p.id === original.record.id) as ProgressPhoto;
      expect(record).toBeDefined();
      // The old path is gone from this device; the record must not still
      // point at it.
      expect(record.uri).not.toBe(original.record.uri);
      expect((await MockFS.getInfoAsync(original.record.uri)).exists).toBe(false);
      expect(record.uri.startsWith(PHOTOS_DIR)).toBe(true);
      // The bytes came through unchanged, not just the metadata.
      expect(await MockFS.readAsStringAsync(record.uri)).toBe(original.bytes);
      expect(record.date).toBe(original.record.date);
      expect(record.createdAt).toBe(original.record.createdAt);
    }
  });

  it('creates the photos directory when the new install has none', async () => {
    await seedPhotos([photoOnDisk(1, '2026-03-01')]);
    await exportBackup();
    const contents = MockFS.__files().get(backupUri()) as string;

    await restoreOnNewDevice(contents);
    expect(MockFS.__directories().has(PHOTOS_DIR)).toBe(true);
  });

  it('drops the record for a photo whose bytes never made it into the file', async () => {
    const kept = photoOnDisk(1, '2026-03-01');
    const lost = photoOnDisk(2, '2026-04-01');
    await seedPhotos([kept, lost], [kept]);
    await exportBackup();
    const contents = MockFS.__files().get(backupUri()) as string;

    expect((await restoreOnNewDevice(contents)).success).toBe(true);

    const restored = await storedPhotos();
    expect(restored.map((p) => p.id)).toEqual(['photo-1']);
    await expectNoDanglingRecords();
  });

  it('round-trips an app with no photos at all', async () => {
    await addWeightLog('2026-05-01', 79);
    const before = await AsyncStorage.getItem(STORAGE_KEYS.weightLogs);
    await exportBackup();
    const contents = MockFS.__files().get(backupUri()) as string;

    const result = await restoreOnNewDevice(contents);
    expect(result.success).toBe(true);
    expect(await AsyncStorage.getItem(STORAGE_KEYS.weightLogs)).toBe(before);
    expect(await storedPhotos()).toEqual([]);
    // Nothing was written into the photo directory on the way through.
    expect([...MockFS.__files().keys()].some((k) => k.startsWith(PHOTOS_DIR))).toBe(false);
  });
});

describe('backups whose photo list and index disagree', () => {
  it('restores a version 1 backup, leaving no broken photo records', async () => {
    // Exactly what the old exporter produced: records, no bytes.
    const legacy = {
      app: 'pulsefit',
      version: 1,
      exportedAt: '2026-02-01T00:00:00.000Z',
      data: {
        [STORAGE_KEYS.weightLogs]: JSON.stringify([{ id: 'w1', date: '2026-02-01', weightKg: 80 }]),
        [STORAGE_KEYS.progressPhotos]: JSON.stringify([
          photoOnDisk(1, '2026-01-01').record,
          photoOnDisk(2, '2026-02-01').record,
        ]),
      },
    };

    const result = await importedPayloadFor(legacy)();
    expect(result.success).toBe(true);
    expect(result.restoredKeys).toBe(2);
    // The rest of a v1 backup still restores in full.
    expect(JSON.parse((await AsyncStorage.getItem(STORAGE_KEYS.weightLogs)) as string)).toHaveLength(1);
    // ...but the gallery is empty rather than full of broken thumbnails.
    expect(await storedPhotos()).toEqual([]);
    await expectNoDanglingRecords();
  });

  it('survives corrupt base64 without throwing out of importBackup', async () => {
    const good = photoOnDisk(1, '2026-03-01');
    const payload = {
      app: 'pulsefit',
      version: 2,
      exportedAt: '2026-03-02T00:00:00.000Z',
      data: {
        [STORAGE_KEYS.progressPhotos]: JSON.stringify([good.record, photoOnDisk(2, '2026-04-01').record]),
      },
      photos: [
        { id: 'photo-1', date: '2026-03-01', createdAt: good.record.createdAt, base64: Buffer.from(good.bytes).toString('base64') },
        { id: 'photo-2', date: '2026-04-01', createdAt: '2026-04-01T08:02:00.000Z', base64: '!!! this is not base64 !!!' },
      ],
    };

    const result = await importedPayloadFor(payload)();
    expect(result.success).toBe(true);

    const restored = await storedPhotos();
    expect(restored.map((p) => p.id)).toEqual(['photo-1']);
    await expectNoDanglingRecords();
  });

  it('ignores photo entries that are not even objects', async () => {
    const payload = {
      app: 'pulsefit',
      version: 2,
      exportedAt: '2026-03-02T00:00:00.000Z',
      data: { [STORAGE_KEYS.progressPhotos]: '[]' },
      photos: [null, 'nope', 42, { id: 'no-bytes', date: '2026-03-01', createdAt: '2026-03-01T00:00:00.000Z' }],
    };

    const result = await importedPayloadFor(payload)();
    expect(result.success).toBe(true);
    expect(await storedPhotos()).toEqual([]);
  });

  it('handles a photos array that is not an array at all', async () => {
    const payload = {
      app: 'pulsefit',
      version: 2,
      exportedAt: '2026-03-02T00:00:00.000Z',
      data: { [STORAGE_KEYS.progressPhotos]: JSON.stringify([photoOnDisk(1, '2026-03-01').record]) },
      photos: 'definitely not an array',
    };

    const result = await importedPayloadFor(payload)();
    expect(result.success).toBe(true);
    expect(await storedPhotos()).toEqual([]);
    await expectNoDanglingRecords();
  });

  it('still writes bytes that arrive without a matching index record', async () => {
    // The reverse drift: the photo list survived, the index didn't. Writing
    // the file is strictly better than discarding an image we were handed.
    const orphan = photoOnDisk(9, '2026-06-01');
    const payload = {
      app: 'pulsefit',
      version: 2,
      exportedAt: '2026-06-02T00:00:00.000Z',
      data: { [STORAGE_KEYS.progressPhotos]: '[]' },
      photos: [
        { id: 'photo-9', date: '2026-06-01', createdAt: orphan.record.createdAt, base64: Buffer.from(orphan.bytes).toString('base64') },
      ],
    };

    const result = await importedPayloadFor(payload)();
    expect(result.success).toBe(true);

    const restored = await storedPhotos();
    expect(restored.map((p) => p.id)).toEqual(['photo-9']);
    expect(restored[0].date).toBe('2026-06-01');
    expect(await MockFS.readAsStringAsync(restored[0].uri)).toBe(orphan.bytes);
    await expectNoDanglingRecords();
  });

  it('leaves the device untouched when the user cancels with photos on disk', async () => {
    const one = photoOnDisk(1, '2026-03-01');
    await seedPhotos([one]);
    MockPicker.__setNextResult({ canceled: true });

    const result = await importBackup();
    expect(result.success).toBe(false);
    expect(result.error).toBe('canceled');
    expect(await storedPhotos()).toHaveLength(1);
    expect((await MockFS.getInfoAsync(one.record.uri)).exists).toBe(true);
  });
});
