import { strengthSessionCalories, caloriesBurned } from '../src/utils/calorieMath';
import { mergeRoutePoints } from '../src/utils/geo';
import { RoutePoint } from '../src/types';

describe('strengthSessionCalories', () => {
  it('is far lower than charging the whole session at a lifting MET', () => {
    // 60 minutes, 20 completed sets (15 min of actual work). Treating all 60
    // minutes as lifting is the inflation this replaces.
    const naive = caloriesBurned(5, 80, 60);
    const split = strengthSessionCalories(5, 80, 60, 20);
    expect(split).toBeLessThan(naive);
    expect(split).toBeGreaterThan(0);
  });

  it('rises with the number of sets actually completed', () => {
    const few = strengthSessionCalories(5, 80, 60, 5);
    const many = strengthSessionCalories(5, 80, 60, 25);
    expect(many).toBeGreaterThan(few);
  });

  it('charges a session with no completed sets at the resting rate only', () => {
    // Opening the screen and walking away is not a workout.
    const resting = strengthSessionCalories(5, 80, 60, 0);
    expect(resting).toBe(Math.round(1.5 * 80 * 1));
  });

  it('never counts more active time than the session lasted', () => {
    // 100 sets in 5 minutes is impossible; active time clamps to the session.
    const clamped = strengthSessionCalories(6, 80, 5, 100);
    const allActive = caloriesBurned(6, 80, 5);
    expect(clamped).toBeLessThanOrEqual(allActive);
  });

  it('returns zero for a zero-length or weightless session rather than NaN', () => {
    expect(strengthSessionCalories(5, 80, 0, 10)).toBe(0);
    expect(strengthSessionCalories(5, 0, 60, 10)).toBe(0);
    expect(strengthSessionCalories(5, 80, -10, 10)).toBe(0);
  });

  it('ignores a negative set count instead of subtracting energy', () => {
    const negative = strengthSessionCalories(5, 80, 30, -5);
    const zero = strengthSessionCalories(5, 80, 30, 0);
    expect(negative).toBe(zero);
  });

  it('scales with bodyweight', () => {
    expect(strengthSessionCalories(5, 100, 45, 15)).toBeGreaterThan(
      strengthSessionCalories(5, 60, 45, 15)
    );
  });

  it('always returns a whole number', () => {
    const value = strengthSessionCalories(5.3, 77.7, 43, 17);
    expect(Number.isInteger(value)).toBe(true);
  });
});

describe('mergeRoutePoints', () => {
  const pt = (t: number, lat = 51.5): RoutePoint => ({ latitude: lat, longitude: -0.1, timestamp: t });

  it('returns an empty route when both sides are empty', () => {
    expect(mergeRoutePoints([], [])).toEqual([]);
  });

  it('keeps foreground points when there is nothing buffered', () => {
    const fg = [pt(1000), pt(2000)];
    expect(mergeRoutePoints(fg, [])).toEqual(fg);
  });

  it('adds background points recorded while the screen was locked', () => {
    const merged = mergeRoutePoints([pt(1000)], [pt(2000), pt(3000)]);
    expect(merged.map((p) => p.timestamp)).toEqual([1000, 2000, 3000]);
  });

  it('does not double-count a fix both sources saw', () => {
    // The overlap at the moment of backgrounding would otherwise inflate
    // distance exactly where the two sources meet.
    const merged = mergeRoutePoints([pt(1000), pt(2000)], [pt(2000), pt(3000)]);
    expect(merged.map((p) => p.timestamp)).toEqual([1000, 2000, 3000]);
  });

  it('orders the result chronologically regardless of input order', () => {
    const merged = mergeRoutePoints([pt(5000), pt(1000)], [pt(3000)]);
    expect(merged.map((p) => p.timestamp)).toEqual([1000, 3000, 5000]);
  });

  it('drops points with an unusable timestamp rather than corrupting the order', () => {
    const junk = [
      { latitude: 51.5, longitude: -0.1, timestamp: NaN } as RoutePoint,
      { latitude: 51.5, longitude: -0.1, timestamp: Infinity } as RoutePoint,
    ];
    const merged = mergeRoutePoints([pt(1000)], junk);
    expect(merged.map((p) => p.timestamp)).toEqual([1000]);
  });

  it('preserves the coordinates of the point it keeps', () => {
    const merged = mergeRoutePoints([], [pt(1000, 52.25)]);
    expect(merged[0].latitude).toBe(52.25);
  });
});
