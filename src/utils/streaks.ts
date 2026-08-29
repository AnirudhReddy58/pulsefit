import { shiftDate, todayStr } from './dates';

// Generic "consecutive days" streak math. Deliberately doesn't know what
// kind of activity it's counting -- callers hand in whatever list of
// yyyy-MM-dd strings represents "something happened on this date" (food
// logged, a workout finished, whatever) and this just walks backwards from
// today counting the unbroken run.
//
// A day only counts as "missed" once it's fully over, so if today has no
// entry yet the streak isn't considered broken -- it just falls back to
// checking whether yesterday kept it alive.
export function computeLoggingStreak(datesWithActivity: string[]): number {
  const unique = new Set(datesWithActivity);
  if (unique.size === 0) return 0;

  const today = todayStr();
  const yesterday = shiftDate(today, -1);

  let cursor: string;
  if (unique.has(today)) {
    cursor = today;
  } else if (unique.has(yesterday)) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let count = 0;
  while (unique.has(cursor)) {
    count++;
    cursor = shiftDate(cursor, -1);
  }
  return count;
}

/**
 * Consecutive days a daily total met or beat a target -- the step streak.
 *
 * Same "today doesn't break it yet" rule as above, and for the same reason:
 * at 9am you haven't failed to hit 10,000 steps, you just haven't hit it
 * yet, so a partial today is skipped rather than counted as a miss. Once
 * today does reach the goal it joins the streak immediately.
 */
export function computeGoalStreak(
  dailyTotals: { date: string; value: number }[],
  goal: number
): number {
  if (goal <= 0) return 0;

  const met = new Set(dailyTotals.filter((d) => d.value >= goal).map((d) => d.date));
  if (met.size === 0) return 0;

  const today = todayStr();
  let cursor = met.has(today) ? today : shiftDate(today, -1);

  let count = 0;
  while (met.has(cursor)) {
    count++;
    cursor = shiftDate(cursor, -1);
  }
  return count;
}
