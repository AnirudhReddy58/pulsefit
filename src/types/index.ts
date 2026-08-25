// Core domain types for PulseFit

export type Gender = 'male' | 'female';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active';

export type Goal = 'lose' | 'maintain' | 'gain';

export type Units = 'metric' | 'imperial';

export interface UserProfile {
  name: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  goalRateKgPerWeek: number; // e.g. 0.25, 0.5, 0.75 (0 for maintain)
  units: Units;
  calorieGoal: number; // computed daily target, but user-editable override
  proteinGoalG: number;
  carbGoalG: number;
  fatGoalG: number;
  waterGoalMl: number;
  onboarded: boolean;
  createdAt: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Macros {
  calories: number;
  proteinG: number;
  carbG: number;
  fatG: number;
}

export interface FoodEntry extends Macros {
  id: string;
  date: string; // yyyy-MM-dd
  mealType: MealType;
  name: string;
  brand?: string;
  quantity: number; // number of servings
  servingLabel: string; // e.g. "100 g" or "1 medium (118 g)"
  source: 'off' | 'custom' | 'builtin';
  sourceId?: string;
  createdAt: string;
}

export interface FoodTemplate extends Macros {
  id: string;
  name: string;
  brand?: string;
  servingLabel: string;
  source: 'off' | 'custom' | 'builtin';
  sourceId?: string;
  imageUrl?: string;
}

export interface WaterEntry {
  id: string;
  date: string;
  amountMl: number;
  createdAt: string;
}

export interface WeightLog {
  id: string;
  date: string;
  weightKg: number;
  createdAt: string;
}

// ----- Exercises -----

export interface ExerciseImage {
  url: string;
  isMain: boolean;
}

export interface ExerciseVideo {
  url: string;
  isMain: boolean;
}

export interface Exercise {
  id: string; // wger base id, or "local:<slug>"
  uuid?: string;
  name: string;
  categoryId: number | null;
  categoryName: string;
  muscleNames: string[];
  secondaryMuscleNames: string[];
  equipmentNames: string[];
  description: string; // HTML-ish text from wger, or plain text for local
  images: ExerciseImage[];
  videos: ExerciseVideo[];
  met: number; // metabolic equivalent for calorie burn estimate
  source: 'wger' | 'local';
}

export interface SetEntry {
  reps: number;
  weightKg: number;
  completed: boolean;
}

export interface WorkoutExercise {
  exerciseId: string;
  exerciseName: string;
  imageUrl?: string;
  sets: SetEntry[];
  durationMin?: number; // for cardio-style entries
  met: number;
}

export interface WorkoutSession {
  id: string;
  date: string;
  name: string;
  startedAt: string;
  finishedAt?: string;
  exercises: WorkoutExercise[];
  caloriesBurned: number;
  durationMin: number;
}

export interface DailySummary {
  date: string;
  caloriesIn: number;
  caloriesOut: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  waterMl: number;
}
