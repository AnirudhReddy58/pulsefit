import { computeLoggingStreak } from '../src/utils/streaks';
import { todayStr, shiftDate } from '../src/utils/dates';

const today = todayStr();
const daysAgo = (n: number) => shiftDate(today, -n);

describe('computeLoggingStreak', () => {
  it('is zero with no activity at all', () => {
    expect(computeLoggingStreak([])).toBe(0);
  });

  it('counts a single entry today as a streak of one', () => {
    expect(computeLoggingStreak([today])).toBe(1);
  });

  it('counts consecutive days ending today', () => {
    expect(computeLoggingStreak([daysAgo(2), daysAgo(1), today])).toBe(3);
  });

  it('keeps the streak alive when today has not been logged yet', () => {
    // Mid-morning, before the user has logged anything: yesterday's streak
    // should still be showing rather than resetting to zero.
    expect(computeLoggingStreak([daysAgo(3), daysAgo(2), daysAgo(1)])).toBe(3);
  });

  it('breaks once a full day has been missed', () => {
    // Nothing today and nothing yesterday -> the run is over.
    expect(computeLoggingStreak([daysAgo(4), daysAgo(3), daysAgo(2)])).toBe(0);
  });

  it('counts only the current run, not the longest historical one', () => {
    const dates = [daysAgo(10), daysAgo(9), daysAgo(8), daysAgo(7), daysAgo(6), daysAgo(1), today];
    expect(computeLoggingStreak(dates)).toBe(2);
  });

  it('is unaffected by several entries on the same day', () => {
    expect(computeLoggingStreak([today, today, today, daysAgo(1)])).toBe(2);
  });

  it('is unaffected by the order the dates arrive in', () => {
    const ordered = [daysAgo(2), daysAgo(1), today];
    const shuffled = [today, daysAgo(2), daysAgo(1)];
    expect(computeLoggingStreak(shuffled)).toBe(computeLoggingStreak(ordered));
  });

  it('ignores dates in the future rather than counting them', () => {
    const future = shiftDate(today, 3);
    expect(computeLoggingStreak([future])).toBe(0);
    expect(computeLoggingStreak([future, today])).toBe(1);
  });

  it('handles a long unbroken run', () => {
    const dates = Array.from({ length: 30 }, (_, i) => daysAgo(i));
    expect(computeLoggingStreak(dates)).toBe(30);
  });

  it('counts a run that ends yesterday without double-counting today', () => {
    expect(computeLoggingStreak([daysAgo(2), daysAgo(1)])).toBe(2);
  });
});
