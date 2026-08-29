import { WorkoutExercise, WorkoutSession, WorkoutTemplate } from '../types';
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

// Workout templates -- a reusable exercise/set plan a user can start a fresh
// workout from, saved either from a past session or the workout currently in
// progress. Only the target reps/weight are kept (not `completed`, which is
// meaningless outside an in-progress session).
export async function getWorkoutTemplates(): Promise<WorkoutTemplate[]> {
  const all = await readCollection<WorkoutTemplate>(STORAGE_KEYS.workoutTemplates);
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveWorkoutTemplate(
  name: string,
  exercises: WorkoutExercise[]
): Promise<WorkoutTemplate> {
  const template: WorkoutTemplate = {
    id: generateId(),
    name,
    exercises: exercises.map((e) => ({
      exerciseId: e.exerciseId,
      exerciseName: e.exerciseName,
      imageUrl: e.imageUrl,
      met: e.met,
      sets: e.sets.map((s) => ({ reps: s.reps, weightKg: s.weightKg })),
    })),
    createdAt: new Date().toISOString(),
  };
  await addItem(STORAGE_KEYS.workoutTemplates, template);
  return template;
}

export async function deleteWorkoutTemplate(id: string): Promise<void> {
  await removeItem<WorkoutTemplate>(STORAGE_KEYS.workoutTemplates, id);
}
