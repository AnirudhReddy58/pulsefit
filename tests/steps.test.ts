import AsyncStorage from '../tests/mocks/asyncStorage';
import { computeGoalStreak } from '../src/utils/streaks';
import {
  getAllDailySteps,
  getStepsForDate,
  recordStepsForDate,
  getRecentStepDays,
} from '../src/storage/stepsRepo';
import { DEFAULT_STEP_GOAL, STEP_GOAL_PRESETS } from '../src/utils/calorieMath';
import { todayStr, shiftDate } from '../src/utils/dates';

beforeEach(() => AsyncStorage.__reset());

const today = todayStr();
const daysAgo = (n: number) => shiftDate(today, -n);

describe('step goal defaults', () => {
  it('defaults to the 10,000 users expect', () => {
    expect(DEFAULT_STEP_GOAL).toBe(10000);
  });

  it('offers ascending presets that include the default', () => {
    expect(STEP_GOAL_PRESETS).toEqual([...STEP_GOAL_PRESETS].sort((a, b) => a - b));
    expect(STEP_GOAL_PRESETS).toContain(DEFAULT_STEP_GOAL);
  });
});

describe('daily step storage', () => {
  it('reports zero for a day never recorded', async () => {
    expect(await getStepsForDate(today)).toBe(0);
  });

  it('records and reads back a day', async () => {
    await recordStepsForDate(today, 4210);
    expect(await getStepsForDate(today)).toBe(4210);
  });

  it('updates a day in place rather than appending duplicates', async () => {
    await recordStepsForDate(today, 1000);
    await recordStepsForDate(today, 2000);
    const all = await getAllDailySteps();
    expect(all).toHaveLength(1);
    expect(all[0].steps).toBe(2000);
  });

  it('never lets a day total go backwards when the sensor restarts', async () => {
    // Android's live counter restarts from zero after a reboot or a fresh
    // subscription. That must not wipe out steps already banked for the day.
    await recordStepsForDate(today, 8000);
    await recordStepsForDate(today, 120);
    expect(await getStepsForDate(today)).toBe(8000);

    // ...but a genuinely higher reading still moves it up.
    await recordStepsForDate(today, 8600);
    expect(await getStepsForDate(today)).toBe(8600);
  });

  it('keeps separate days separate', async () => {
    await recordStepsForDate(daysAgo(1), 9000);
    await recordStepsForDate(today, 3000);
    expect(await getStepsForDate(daysAgo(1))).toBe(9000);
    expect(await getStepsForDate(today)).toBe(3000);
  });

  it('rounds fractional sensor readings to whole steps', async () => {
    await recordStepsForDate(today, 1234.7);
    expect(await getStepsForDate(today)).toBe(1235);
  });

  it('ignores nonsense readings instead of storing them', async () => {
    await recordStepsForDate(today, 5000);
    await recordStepsForDate(today, NaN);
    await recordStepsForDate(today, -100);
    await recordStepsForDate(today, Infinity);
    expect(await getStepsForDate(today)).toBe(5000);
  });

  it('returns days oldest-first for charting', async () => {
    await recordStepsForDate(daysAgo(1), 100);
    await recordStepsForDate(daysAgo(3), 300);
    await recordStepsForDate(today, 200);
    expect((await getAllDailySteps()).map((d) => d.date)).toEqual([daysAgo(3), daysAgo(1), today]);
  });

  it('limits history to the most recent N days when asked', async () => {
    for (let i = 0; i < 10; i++) await recordStepsForDate(daysAgo(i), 1000 + i);
    const recent = await getRecentStepDays(3);
    expect(recent).toHaveLength(3);
    expect(recent.map((d) => d.date)).toEqual([daysAgo(2), daysAgo(1), today]);
  });

  it('stamps each record with an update time', async () => {
    await recordStepsForDate(today, 500);
    const [rec] = await getAllDailySteps();
    expect(Number.isNaN(Date.parse(rec.updatedAt))).toBe(false);
  });
});

describe('computeGoalStreak', () => {
  const days = (entries: [number, number][]) => entries.map(([ago, value]) => ({ date: daysAgo(ago), value }));

  it('is zero with no history', () => {
    expect(computeGoalStreak([], 10000)).toBe(0);
  });

  it('counts consecutive days that met the goal', () => {
    expect(computeGoalStreak(days([[0, 12000], [1, 10500], [2, 11000]]), 10000)).toBe(3);
  });

  it('does not count days that fell short', () => {
    expect(computeGoalStreak(days([[0, 12000], [1, 4000], [2, 11000]]), 10000)).toBe(1);
  });

  it('counts a day that exactly meets the goal', () => {
    expect(computeGoalStreak(days([[0, 10000]]), 10000)).toBe(1);
  });

  it('does not break the streak just because today is still in progress', () => {
    // Mid-morning at 2,000 steps you haven't failed, you just aren't done.
    expect(computeGoalStreak(days([[0, 2000], [1, 11000], [2, 10200]]), 10000)).toBe(2);
  });

  it('breaks once a completed day missed the goal', () => {
    expect(computeGoalStreak(days([[0, 2000], [1, 3000], [2, 11000]]), 10000)).toBe(0);
  });

  it('reflects a changed goal against the same history', () => {
    const history = days([[0, 8000], [1, 8000], [2, 8000]]);
    expect(computeGoalStreak(history, 10000)).toBe(0);
    expect(computeGoalStreak(history, 7500)).toBe(3);
  });

  it('returns zero for a nonsensical goal rather than dividing by it', () => {
    expect(computeGoalStreak(days([[0, 5000]]), 0)).toBe(0);
    expect(computeGoalStreak(days([[0, 5000]]), -100)).toBe(0);
  });

  it('is order-independent', () => {
    const forward = days([[0, 12000], [1, 10500], [2, 11000]]);
    expect(computeGoalStreak([...forward].reverse(), 10000)).toBe(3);
  });

  it('counts a long run', () => {
    const long = Array.from({ length: 30 }, (_, i) => ({ date: daysAgo(i), value: 11000 }));
    expect(computeGoalStreak(long, 10000)).toBe(30);
  });

  it('ignores future-dated entries', () => {
    const withFuture = [{ date: shiftDate(today, 2), value: 20000 }, ...days([[0, 11000]])];
    expect(computeGoalStreak(withFuture, 10000)).toBe(1);
  });
});
