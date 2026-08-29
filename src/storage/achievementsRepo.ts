import { UnlockedAchievement } from '../types';
import { readCollection, writeCollection } from './db';
import { STORAGE_KEYS } from './keys';
import { ACHIEVEMENTS, AchievementDef } from '../data/achievements';
import { computeLoggingStreak, computeGoalStreak } from '../utils/streaks';
import { getAllDailySteps } from './stepsRepo';
import { DEFAULT_STEP_GOAL } from '../utils/calorieMath';
import { shiftDate, todayStr } from '../utils/dates';
import { getFoodEntriesInRange } from './foodRepo';
import { getWorkoutSessions } from './workoutRepo';
import { getCardioActivities } from './cardioRepo';
import { getWeightLogs } from './weightRepo';
import { getWaterTotalForDate } from './waterRepo';
import { getProfile } from './profileRepo';
import { computePersonalRecords } from '../utils/personalRecords';

// How far back we look when evaluating things like logging streaks. 90 days
// is comfortably more than the longest streak we currently check for (30),
// and cheap enough to pull in one call.
const EVAL_WINDOW_DAYS = 90;

export async function getUnlockedAchievements(): Promise<UnlockedAchievement[]> {
  return readCollection<UnlockedAchievement>(STORAGE_KEYS.unlockedAchievements);
}

export async function unlockAchievement(id: string): Promise<void> {
  const unlocked = await getUnlockedAchievements();
  if (unlocked.some((u) => u.id === id)) return;
  const next: UnlockedAchievement[] = [...unlocked, { id, unlockedAt: new Date().toISOString() }];
  await writeCollection(STORAGE_KEYS.unlockedAchievements, next);
}

// Checks every achievement condition against current data and unlocks any
// that are newly met. Safe to call as often as you like (e.g. every time the
// achievements screen opens) -- already-unlocked ones are skipped, and
// nothing here is destructive. Returns whatever got newly unlocked this call
// so a caller can show a little "achievement unlocked" moment if it wants
// to, but that's entirely optional.
export async function checkAndUnlockAchievements(): Promise<AchievementDef[]> {
  const today = todayStr();
  const windowStart = shiftDate(today, -EVAL_WINDOW_DAYS);

  const [foodEntries, sessions, cardioActivities, weightLogs, profile, alreadyUnlocked, stepDays] = await Promise.all([
    getFoodEntriesInRange(windowStart, today),
    getWorkoutSessions(),
    getCardioActivities(),
    getWeightLogs(),
    getProfile(),
    getUnlockedAchievements(),
    getAllDailySteps(),
  ]);

  const stepGoal = profile?.stepGoal ?? DEFAULT_STEP_GOAL;
  const stepStreak = computeGoalStreak(
    stepDays.map((d) => ({ date: d.date, value: d.steps })),
    stepGoal
  );

  const unlockedIds = new Set(alreadyUnlocked.map((u) => u.id));
  const uniqueFoodDates = [...new Set(foodEntries.map((e) => e.date))];
  const foodStreak = computeLoggingStreak(uniqueFoodDates);
  const prCount = Object.keys(computePersonalRecords(sessions)).length;

  let hydratedWeek = false;
  if (profile) {
    const last7 = Array.from({ length: 7 }, (_, i) => shiftDate(today, -i));
    const totals = await Promise.all(last7.map((d) => getWaterTotalForDate(d)));
    hydratedWeek = totals.every((total) => total >= profile.waterGoalMl);
  }

  const conditions: Record<string, boolean> = {
    'first-food-log': foodEntries.length >= 1,
    'first-workout': sessions.length >= 1,
    'first-gps-activity': cardioActivities.length >= 1,
    'streak-3-food': foodStreak >= 3,
    'streak-7-food': foodStreak >= 7,
    'streak-30-food': foodStreak >= 30,
    'first-pr': prCount >= 1,
    'workouts-5': sessions.length >= 5,
    'workouts-10': sessions.length >= 10,
    'first-5k': cardioActivities.some((a) => a.distanceM >= 5000),
    'water-week': hydratedWeek,
    'weight-10': weightLogs.length >= 10,
    'steps-goal-first': stepDays.some((d) => d.steps >= stepGoal),
    'steps-streak-7': stepStreak >= 7,
    'steps-20k': stepDays.some((d) => d.steps >= 20000),
  };

  const newlyUnlocked: AchievementDef[] = [];
  for (const def of ACHIEVEMENTS) {
    if (unlockedIds.has(def.id)) continue;
    if (conditions[def.id]) newlyUnlocked.push(def);
  }

  for (const def of newlyUnlocked) {
    await unlockAchievement(def.id);
  }

  return newlyUnlocked;
}
