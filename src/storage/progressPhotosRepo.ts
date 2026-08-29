// Note: expo-file-system's default export was rewritten around a File/Directory
// class API in SDK 54+. The plain path-string functions we want here
// (documentDirectory, makeDirectoryAsync, copyAsync, deleteAsync) still exist,
// just moved under the /legacy entry point.
import * as FileSystem from 'expo-file-system/legacy';
import { ProgressPhoto } from '../types';
import { addItem, generateId, readCollection, removeItem } from './db';
import { STORAGE_KEYS } from './keys';

const PHOTOS_DIR = `${FileSystem.documentDirectory}progress_photos/`;

async function ensureDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(PHOTOS_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(PHOTOS_DIR, { intermediates: true });
  }
}

export async function getProgressPhotos(): Promise<ProgressPhoto[]> {
  const all = await readCollection<ProgressPhoto>(STORAGE_KEYS.progressPhotos);
  return all.sort((a, b) => b.date.localeCompare(a.date));
}

export async function addProgressPhotoFromUri(sourceUri: string, date: string): Promise<ProgressPhoto> {
  await ensureDir();
  const destUri = `${PHOTOS_DIR}${generateId()}.jpg`;
  await FileSystem.copyAsync({ from: sourceUri, to: destUri });

  const entry: ProgressPhoto = {
    id: generateId(),
    date,
    uri: destUri,
    createdAt: new Date().toISOString(),
  };
  await addItem(STORAGE_KEYS.progressPhotos, entry);
  return entry;
}

export async function deleteProgressPhoto(id: string): Promise<void> {
  const all = await readCollection<ProgressPhoto>(STORAGE_KEYS.progressPhotos);
  const photo = all.find((p) => p.id === id);
  if (photo) {
    await FileSystem.deleteAsync(photo.uri, { idempotent: true });
  }
  await removeItem<ProgressPhoto>(STORAGE_KEYS.progressPhotos, id);
}

/**
 * Deletes every stored photo file.
 *
 * The images live as JPGs in the app's document directory, not in
 * AsyncStorage -- so clearing AsyncStorage removes only the index and leaves
 * the actual photographs sitting on disk. For a "delete everything" action on
 * an app holding progress photos, that is the difference between the user's
 * data being gone and merely being unlisted.
 */
export async function deleteAllProgressPhotoFiles(): Promise<void> {
  try {
    const info = await FileSystem.getInfoAsync(PHOTOS_DIR);
    if (info.exists) {
      await FileSystem.deleteAsync(PHOTOS_DIR, { idempotent: true });
    }
  } catch (err) {
    console.warn('[progressPhotos] failed to delete photo directory', err);
  }
}
