import { Exercise } from '../types';
import { readObject, writeObject } from './db';
import { STORAGE_KEYS } from './keys';
import { LOCAL_EXERCISES } from '../data/localExercises';
import { syncAllExercises, SyncProgress } from '../services/wger';

interface CacheMeta {
  lastSyncedAt: string | null;
  count: number;
}

export async function getCachedExercises(): Promise<Exercise[]> {
  const cached = await readObject<Exercise[]>(STORAGE_KEYS.exerciseCache);
  if (cached && cached.length > 0) return cached;
  // No cache yet (first launch / offline): guaranteed local set so the
  // library screen is never empty.
  return LOCAL_EXERCISES;
}

export async function getCacheMeta(): Promise<CacheMeta> {
  return (await readObject<CacheMeta>(STORAGE_KEYS.exerciseCacheMeta)) ?? { lastSyncedAt: null, count: 0 };
}

export async function refreshExerciseLibrary(
  onProgress?: (p: SyncProgress) => void
): Promise<{ exercises: Exercise[]; error: string | null }> {
  try {
    const remote = await syncAllExercises(onProgress);
    // Merge: local curated set first (guaranteed good instructions), then
    // wger entries, de-duplicating by lowercase name so we don't show the
    // same exercise twice.
    const seenNames = new Set(LOCAL_EXERCISES.map((e) => e.name.toLowerCase()));
    const merged: Exercise[] = [...LOCAL_EXERCISES];
    for (const ex of remote) {
      const key = ex.name.toLowerCase();
      if (!seenNames.has(key)) {
        seenNames.add(key);
        merged.push(ex);
      }
    }
    await writeObject(STORAGE_KEYS.exerciseCache, merged);
    await writeObject<CacheMeta>(STORAGE_KEYS.exerciseCacheMeta, {
      lastSyncedAt: new Date().toISOString(),
      count: merged.length,
    });
    return { exercises: merged, error: null };
  } catch (err: any) {
    console.warn('[exerciseRepo] refresh failed', err);
    const existing = await getCachedExercises();
    return { exercises: existing, error: err?.message ?? 'Failed to sync exercise library' };
  }
}

export function searchExercises(
  exercises: Exercise[],
  query: string,
  categoryFilter: string | null,
  equipmentFilter: string | null
): Exercise[] {
  let results = exercises;
  if (categoryFilter) {
    results = results.filter((e) => e.categoryName === categoryFilter);
  }
  if (equipmentFilter) {
    results = results.filter((e) => e.equipmentNames.includes(equipmentFilter));
  }
  if (query.trim()) {
    const q = query.trim().toLowerCase();
    results = results.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.muscleNames.some((m) => m.toLowerCase().includes(q)) ||
        e.categoryName.toLowerCase().includes(q)
    );
  }
  return results;
}

export function getExerciseCategories(exercises: Exercise[]): string[] {
  const set = new Set(exercises.map((e) => e.categoryName));
  return Array.from(set).sort();
}

export function getExerciseEquipment(exercises: Exercise[]): string[] {
  const set = new Set(exercises.flatMap((e) => e.equipmentNames));
  return Array.from(set).sort();
}
