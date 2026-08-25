import { useCallback } from 'react';
import { Exercise, WorkoutExercise } from '../types';
import { readObject, writeObject, removeObject } from '../storage/db';
import { STORAGE_KEYS } from '../storage/keys';

export interface ActiveWorkout {
  name: string;
  startedAt: string;
  exercises: WorkoutExercise[];
}

export function useActiveWorkout() {
  const getActiveWorkout = useCallback(async (): Promise<ActiveWorkout | null> => {
    return readObject<ActiveWorkout>(STORAGE_KEYS.activeWorkout);
  }, []);

  const startWorkout = useCallback(async (name = 'Workout'): Promise<ActiveWorkout> => {
    const workout: ActiveWorkout = { name, startedAt: new Date().toISOString(), exercises: [] };
    await writeObject(STORAGE_KEYS.activeWorkout, workout);
    return workout;
  }, []);

  const addExerciseToActiveWorkout = useCallback(async (exercise: Exercise): Promise<ActiveWorkout> => {
    let workout = await readObject<ActiveWorkout>(STORAGE_KEYS.activeWorkout);
    if (!workout) {
      workout = { name: 'Workout', startedAt: new Date().toISOString(), exercises: [] };
    }
    const mainImage = exercise.images.find((i) => i.isMain) ?? exercise.images[0];
    const alreadyIn = workout.exercises.some((e) => e.exerciseId === exercise.id);
    if (!alreadyIn) {
      const newExercise: WorkoutExercise = {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        imageUrl: mainImage?.url,
        sets: [{ reps: 10, weightKg: 0, completed: false }],
        met: exercise.met,
      };
      workout = { ...workout, exercises: [...workout.exercises, newExercise] };
    }
    await writeObject(STORAGE_KEYS.activeWorkout, workout);
    return workout;
  }, []);

  const updateActiveWorkout = useCallback(async (workout: ActiveWorkout): Promise<void> => {
    await writeObject(STORAGE_KEYS.activeWorkout, workout);
  }, []);

  const clearActiveWorkout = useCallback(async (): Promise<void> => {
    await removeObject(STORAGE_KEYS.activeWorkout);
  }, []);

  return {
    getActiveWorkout,
    startWorkout,
    addExerciseToActiveWorkout,
    updateActiveWorkout,
    clearActiveWorkout,
  };
}
