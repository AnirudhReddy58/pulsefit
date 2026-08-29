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
  // Daily step target. Optional so profiles saved before step tracking
  // existed still load; readers fall back to DEFAULT_STEP_GOAL.
  stepGoal?: number;
  onboarded: boolean;
  createdAt: string;
}

// One day's step total, cached locally. Android can't be asked for a past
// day's count (see services/pedometer.ts), so anything we observe has to be
// written down as we go or it's gone.
export interface DailySteps {
  date: string; // yyyy-MM-dd
  steps: number;
  updatedAt: string;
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

// ----- Workout templates -----

export interface TemplateSet {
  reps: number;
  weightKg: number;
}

export interface WorkoutTemplateExercise {
  exerciseId: string;
  exerciseName: string;
  imageUrl?: string;
  met: number;
  sets: TemplateSet[];
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  exercises: WorkoutTemplateExercise[];
  createdAt: string;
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

// ----- Cardio / GPS activity tracking -----

export type CardioActivityType = 'run' | 'walk' | 'cycle';

export interface RoutePoint {
  latitude: number;
  longitude: number;
  timestamp: number; // ms epoch
  altitude?: number | null;
  speed?: number | null; // m/s, from GPS if available
}

export interface CardioActivity {
  id: string;
  type: CardioActivityType;
  date: string; // yyyy-MM-dd
  startedAt: string; // ISO
  finishedAt: string; // ISO
  durationSec: number;
  distanceM: number;
  avgPaceSecPerKm: number | null; // null if distance is 0
  caloriesBurned: number;
  route: RoutePoint[];
  steps: number | null;
}

// ----- Personal records -----

export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  bestWeightKg: number;
  bestReps: number;
  estOneRepMaxKg: number;
  achievedDate: string; // yyyy-MM-dd
}

// ----- Body measurements -----

export type MeasurementType = 'waist' | 'chest' | 'hips' | 'arm' | 'thigh' | 'neck';

export interface BodyMeasurement {
  id: string;
  date: string; // yyyy-MM-dd
  type: MeasurementType;
  valueCm: number;
  createdAt: string;
}

// ----- Progress photos -----

export interface ProgressPhoto {
  id: string;
  date: string; // yyyy-MM-dd
  uri: string; // local file uri, copied into the app's document directory
  createdAt: string;
}

// ----- Achievements -----

export interface UnlockedAchievement {
  id: string; // matches an id in data/achievements.ts
  unlockedAt: string;
}

// ----- Circuit / interval training -----

export interface CircuitExercise {
  exerciseId: string;
  exerciseName: string;
  imageUrl?: string;
  workSec: number;
}

export interface CircuitSession {
  id: string;
  date: string; // yyyy-MM-dd
  name: string;
  exercises: CircuitExercise[];
  rounds: number;
  restSec: number;
  durationSec: number;
  caloriesBurned: number;
  startedAt: string;
  finishedAt: string;
}

// ----- Reminders -----

export interface ReminderSettings {
  waterEnabled: boolean;
  waterTimes: string[]; // "HH:mm", 24h
  mealRemindersEnabled: boolean;
  mealTimes: string[]; // "HH:mm"
  workoutReminderEnabled: boolean;
  workoutReminderTime: string; // "HH:mm"
  workoutReminderDays: number[]; // 0 (Sun) - 6 (Sat)
}
