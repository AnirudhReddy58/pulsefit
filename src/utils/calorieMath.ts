import { ActivityLevel, Gender, Goal } from '../types';

// Mifflin-St Jeor equation -- the formula used by most modern fitness apps
// (more accurate across body types than the older Harris-Benedict formula).
export function calculateBMR(gender: Gender, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return gender === 'male' ? base + 5 : base - 161;
}

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2, // little to no exercise
  light: 1.375, // light exercise 1-3 days/week
  moderate: 1.55, // moderate exercise 3-5 days/week
  active: 1.725, // hard exercise 6-7 days/week
  very_active: 1.9, // very hard exercise + physical job
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'Sedentary (little or no exercise)',
  light: 'Lightly active (1-3 days/week)',
  moderate: 'Moderately active (3-5 days/week)',
  active: 'Very active (6-7 days/week)',
  very_active: 'Extremely active (athlete / physical job)',
};

export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  return bmr * ACTIVITY_MULTIPLIERS[activityLevel];
}

// 1 kg of body fat ~= 7700 kcal. A weekly rate of change translates to a
// daily calorie surplus/deficit.
export function calorieAdjustmentForGoal(goal: Goal, rateKgPerWeek: number): number {
  if (goal === 'maintain') return 0;
  const dailyDelta = (rateKgPerWeek * 7700) / 7;
  return goal === 'lose' ? -dailyDelta : dailyDelta;
}

export function calculateCalorieGoal(
  gender: Gender,
  weightKg: number,
  heightCm: number,
  age: number,
  activityLevel: ActivityLevel,
  goal: Goal,
  rateKgPerWeek: number
): number {
  const bmr = calculateBMR(gender, weightKg, heightCm, age);
  const tdee = calculateTDEE(bmr, activityLevel);
  const adjusted = tdee + calorieAdjustmentForGoal(goal, rateKgPerWeek);
  // Safety floor so recommendations never go dangerously low
  const floor = gender === 'male' ? 1500 : 1200;
  return Math.round(Math.max(adjusted, floor));
}

export interface MacroSplit {
  proteinG: number;
  carbG: number;
  fatG: number;
}

// Balanced macro split: protein prioritized (per kg bodyweight for muscle
// retention), remaining calories split between carbs and fat.
export function calculateMacroGoals(calorieGoal: number, weightKg: number, goal: Goal): MacroSplit {
  const proteinPerKg = goal === 'lose' ? 2.0 : goal === 'gain' ? 1.8 : 1.6;
  const proteinG = Math.round(weightKg * proteinPerKg);
  const proteinCals = proteinG * 4;

  const fatPct = 0.28;
  const fatCals = calorieGoal * fatPct;
  const fatG = Math.round(fatCals / 9);

  const remainingCals = Math.max(calorieGoal - proteinCals - fatCals, 0);
  const carbG = Math.round(remainingCals / 4);

  return { proteinG, carbG, fatG };
}

// Water goal: ~35 ml per kg of bodyweight, standard hydration guidance.
export function calculateWaterGoalMl(weightKg: number): number {
  return Math.round((weightKg * 35) / 50) * 50; // round to nearest 50ml
}

export function kgToLb(kg: number): number {
  return kg * 2.20462;
}
export function lbToKg(lb: number): number {
  return lb / 2.20462;
}
export function cmToFtIn(cm: number): { ft: number; inch: number } {
  const totalInches = cm / 2.54;
  const ft = Math.floor(totalInches / 12);
  const inch = Math.round(totalInches % 12);
  return { ft, inch };
}
export function ftInToCm(ft: number, inch: number): number {
  return (ft * 12 + inch) * 2.54;
}

// Calories burned = MET x weight(kg) x duration(hours)
export function caloriesBurned(met: number, weightKg: number, durationMin: number): number {
  return Math.round(met * weightKg * (durationMin / 60));
}
