import { DailySteps } from '../types';
import { readCollection, writeCollection } from './db';
import { STORAGE_KEYS } from './keys';

// Per-day step totals kept on device.
//
// This exists because Android can't be asked "how many steps on Tuesday?" --
// expo-sensors only reports steps since you subscribed, so any day's total
// has to be recorded while it's happening or it's lost for good. Writing each
// observation down is what makes streaks and history possible at all.
//
// Totals only ever move up within a day. A later reading that's lower than
// what's already stored means the sensor restarted (device reboot, or a fresh
// subscription after the app was killed), not that the user un-walked those
// steps -- so we keep the higher number rather than overwriting.

const MAX_DAYS_KEPT = 400;

export async function getAllDailySteps(): Promise<DailySteps[]> {
  const all = await readCollection<DailySteps>(STORAGE_KEYS.dailySteps);
  return all.sort((a, b) => a.date.localeCompare(b.date));
}

export async function getStepsForDate(date: string): Promise<number> {
  const all = await readCollection<DailySteps>(STORAGE_KEYS.dailySteps);
  return all.find((d) => d.date === date)?.steps ?? 0;
}

/**
 * Records a step total for a day, never letting the stored figure go
 * backwards. Returns the total actually stored.
 */
export async function recordStepsForDate(date: string, steps: number): Promise<number> {
  if (!Number.isFinite(steps) || steps < 0) return getStepsForDate(date);

  const all = await readCollection<DailySteps>(STORAGE_KEYS.dailySteps);
  const existing = all.find((d) => d.date === date);
  const next = existing ? Math.max(existing.steps, Math.round(steps)) : Math.round(steps);

  const updated: DailySteps = { date, steps: next, updatedAt: new Date().toISOString() };
  const others = all.filter((d) => d.date !== date);
  const trimmed = [...others, updated].sort((a, b) => a.date.localeCompare(b.date)).slice(-MAX_DAYS_KEPT);

  await writeCollection(STORAGE_KEYS.dailySteps, trimmed);
  return next;
}

/** Most recent `days` entries, oldest first -- for charts and streaks. */
export async function getRecentStepDays(days: number): Promise<DailySteps[]> {
  const all = await getAllDailySteps();
  return all.slice(-days);
}
