import { Exercise } from '../types';
import { addItem, generateId, readCollection, removeItem } from './db';
import { STORAGE_KEYS } from './keys';

export async function getCustomExercises(): Promise<Exercise[]> {
  return readCollection<Exercise>(STORAGE_KEYS.customExercises);
}

export async function addCustomExercise(input: {
  name: string;
  categoryName: string;
  muscleNames: string[];
  secondaryMuscleNames: string[];
  equipmentNames: string[];
  description: string;
}): Promise<Exercise> {
  const full: Exercise = {
    id: `local:custom-${generateId()}`,
    categoryId: null,
    images: [],
    videos: [],
    // We don't ask the user for a MET value when they add their own move --
    // 5 (moderate general activity) is a reasonable default until/unless
    // calorie estimates for custom exercises get more precise.
    met: 5,
    source: 'local',
    ...input,
  };
  await addItem(STORAGE_KEYS.customExercises, full);
  return full;
}

export async function deleteCustomExercise(id: string): Promise<void> {
  await removeItem<Exercise>(STORAGE_KEYS.customExercises, id);
}
