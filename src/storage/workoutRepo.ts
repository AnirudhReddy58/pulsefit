import { WorkoutSession } from '../types';
import { addItem, generateId, readCollection, removeItem, writeCollection } from './db';
import { STORAGE_KEYS } from './keys';

export async function getWorkoutSessions(): Promise<WorkoutSession[]> {
  const all = await readCollection<WorkoutSession>(STORAGE_KEYS.workoutSessions);
  return all.sort((a, b) => b.date.localeCompare(a.date));
}

export async function getWorkoutSessionsForDate(date: string): Promise<WorkoutSession[]> {
  const all = await readCollection<WorkoutSession>(STORAGE_KEYS.workoutSessions);
  return all.filter((s) => s.date === date);
}

export async function saveWorkoutSession(
  session: Omit<WorkoutSession, 'id'> & { id?: string }
): Promise<WorkoutSession> {
  if (session.id) {
    const all = await readCollection<WorkoutSession>(STORAGE_KEYS.workoutSessions);
    const next = all.map((s) => (s.id === session.id ? ({ ...s, ...session } as WorkoutSession) : s));
    await writeCollection(STORAGE_KEYS.workoutSessions, next);
    return { ...(session as WorkoutSession) };
  }
  const full: WorkoutSession = { ...session, id: generateId() } as WorkoutSession;
  await addItem(STORAGE_KEYS.workoutSessions, full);
  return full;
}

export async function deleteWorkoutSession(id: string): Promise<void> {
  await removeItem<WorkoutSession>(STORAGE_KEYS.workoutSessions, id);
}

// Favorite exercises
export async function getFavoriteExerciseIds(): Promise<string[]> {
  return readCollection<string>(STORAGE_KEYS.favoriteExercises);
}

export async function toggleFavoriteExercise(exerciseId: string): Promise<string[]> {
  const favs = await readCollection<string>(STORAGE_KEYS.favoriteExercises);
  const next = favs.includes(exerciseId)
    ? favs.filter((id) => id !== exerciseId)
    : [...favs, exerciseId];
  await writeCollection(STORAGE_KEYS.favoriteExercises, next);
  return next;
}
