import { UserProfile } from '../types';
import { readObject, writeObject, removeObject } from './db';
import { STORAGE_KEYS } from './keys';

export async function getProfile(): Promise<UserProfile | null> {
  return readObject<UserProfile>(STORAGE_KEYS.profile);
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  await writeObject(STORAGE_KEYS.profile, profile);
}

export async function updateProfile(patch: Partial<UserProfile>): Promise<UserProfile | null> {
  const current = await getProfile();
  if (!current) return null;
  const next = { ...current, ...patch };
  await writeObject(STORAGE_KEYS.profile, next);
  return next;
}

export async function clearProfile(): Promise<void> {
  await removeObject(STORAGE_KEYS.profile);
}
