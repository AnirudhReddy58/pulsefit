import {
  estimateMetFromSpeed,
  averageSpeedMs,
  estimateActivityMet,
} from '../src/utils/metEstimation';
import { CardioActivityType } from '../src/types';

const TYPES: CardioActivityType[] = ['walk', 'run', 'cycle'];

describe('estimateMetFromSpeed -- walking bands', () => {
  it('puts a stroll in the lowest band', () => {
    expect(estimateMetFromSpeed('walk', 0.5)).toBe(2.0);
    expect(estimateMetFromSpeed('walk', 0.89)).toBe(2.0);
  });

  it('steps up through the published bands', () => {
    expect(estimateMetFromSpeed('walk', 1.0)).toBe(2.8);
    expect(estimateMetFromSpeed('walk', 1.25)).toBe(3.5);
    expect(estimateMetFromSpeed('walk', 1.4)).toBe(4.3);
    expect(estimateMetFromSpeed('walk', 1.6)).toBe(5.0);
    expect(estimateMetFromSpeed('walk', 2.0)).toBe(6.3);
  });

  it('treats each band boundary as inclusive of its lower edge', () => {
    expect(estimateMetFromSpeed('walk', 0.9)).toBe(2.8);
    expect(estimateMetFromSpeed('walk', 1.2)).toBe(3.5);
    expect(estimateMetFromSpeed('walk', 1.34)).toBe(4.3);
    expect(estimateMetFromSpeed('walk', 1.56)).toBe(5.0);
    expect(estimateMetFromSpeed('walk', 1.79)).toBe(6.3);
  });

  it('saturates at the top band instead of extrapolating', () => {
    expect(estimateMetFromSpeed('walk', 5)).toBe(6.3);
    expect(estimateMetFromSpeed('walk', 1000)).toBe(6.3);
    expect(estimateMetFromSpeed('walk', Infinity)).toBe(6.3);
  });
});

describe('estimateMetFromSpeed -- running bands', () => {
  it('covers the slow end and the fast end', () => {
    expect(estimateMetFromSpeed('run', 1.5)).toBe(6.0);
    expect(estimateMetFromSpeed('run', 2.2)).toBe(8.3);
    expect(estimateMetFromSpeed('run', 2.7)).toBe(9.8);
    expect(estimateMetFromSpeed('run', 3.1)).toBe(11.0);
    expect(estimateMetFromSpeed('run', 3.6)).toBe(12.8);
    expect(estimateMetFromSpeed('run', 4.2)).toBe(14.5);
    expect(estimateMetFromSpeed('run', 4.8)).toBe(16.0);
    expect(estimateMetFromSpeed('run', 12)).toBe(16.0); // faster than any human
  });

  it('maps familiar paces onto the expected bands', () => {
    // 5:00/km is 3.33 m/s -- harder than the old fixed 9.8 assumed.
    expect(estimateMetFromSpeed('run', 1000 / 300)).toBe(11.0);
    // The old fixed 9.8 turns out to describe a ~5:50/km jog.
    expect(estimateMetFromSpeed('run', 1000 / 350)).toBe(9.8);
  });

  it('sits just under the next band at the boundary minus an epsilon', () => {
    expect(estimateMetFromSpeed('run', 2.7 - 1e-9)).toBe(8.3);
    expect(estimateMetFromSpeed('run', 4.8 - 1e-9)).toBe(14.5);
  });
});

describe('estimateMetFromSpeed -- cycling bands', () => {
  it('covers leisure through racing pace', () => {
    expect(estimateMetFromSpeed('cycle', 2)).toBe(4.0);
    expect(estimateMetFromSpeed('cycle', 3.6)).toBe(6.8);
    expect(estimateMetFromSpeed('cycle', 5.1)).toBe(8.0);
    expect(estimateMetFromSpeed('cycle', 6.7)).toBe(10.0);
    expect(estimateMetFromSpeed('cycle', 8.5)).toBe(12.0);
    expect(estimateMetFromSpeed('cycle', 10.7)).toBe(15.8);
    expect(estimateMetFromSpeed('cycle', 25)).toBe(15.8);
  });

  it('rates cycling below running at the same speed in the shared range', () => {
    // A cyclist coasting at 4 m/s is working far less than a runner holding it.
    expect(estimateMetFromSpeed('cycle', 4)).toBeLessThan(estimateMetFromSpeed('run', 4));
  });
});

describe('estimateMetFromSpeed -- bad input', () => {
  it('never returns a negative, zero or non-finite MET', () => {
    const speeds = [NaN, Infinity, -Infinity, -5, -0.0001, 0, 0.0001, 1, 100, 1e12];
    for (const type of TYPES) {
      for (const speed of speeds) {
        const met = estimateMetFromSpeed(type, speed);
        expect(Number.isFinite(met)).toBe(true);
        expect(met).toBeGreaterThan(0);
      }
    }
  });

  it('falls to the lowest band for NaN, negative and zero speeds', () => {
    expect(estimateMetFromSpeed('run', NaN)).toBe(6.0);
    expect(estimateMetFromSpeed('run', -3)).toBe(6.0);
    expect(estimateMetFromSpeed('run', 0)).toBe(6.0);
    expect(estimateMetFromSpeed('walk', -Infinity)).toBe(2.0);
    expect(estimateMetFromSpeed('cycle', NaN)).toBe(4.0);
  });

  it('stays within the band table for every type at any speed', () => {
    const ranges: Record<CardioActivityType, [number, number]> = {
      walk: [2.0, 6.3],
      run: [6.0, 16.0],
      cycle: [4.0, 15.8],
    };
    for (const type of TYPES) {
      const [lo, hi] = ranges[type];
      for (let s = -5; s <= 30; s += 0.05) {
        const met = estimateMetFromSpeed(type, s);
        expect(met).toBeGreaterThanOrEqual(lo);
        expect(met).toBeLessThanOrEqual(hi);
      }
    }
  });

  it('is monotonic: faster never burns less', () => {
    for (const type of TYPES) {
      let prev = 0;
      for (let s = 0; s <= 20; s += 0.01) {
        const met = estimateMetFromSpeed(type, s);
        expect(met).toBeGreaterThanOrEqual(prev);
        prev = met;
      }
    }
  });

  it('does not blow up on an unrecognised activity type', () => {
    const met = estimateMetFromSpeed('swim' as CardioActivityType, 1.5);
    expect(Number.isFinite(met)).toBe(true);
    expect(met).toBeGreaterThan(0);
  });
});

describe('averageSpeedMs', () => {
  it('is distance over duration', () => {
    expect(averageSpeedMs(1000, 500)).toBe(2);
    expect(averageSpeedMs(5000, 1500)).toBeCloseTo(3.333, 3);
  });

  it('returns 0 rather than Infinity for a zero or negative duration', () => {
    expect(averageSpeedMs(1000, 0)).toBe(0);
    expect(averageSpeedMs(1000, -60)).toBe(0);
  });

  it('returns 0 rather than NaN for 0 distance and 0 duration', () => {
    expect(averageSpeedMs(0, 0)).toBe(0);
    expect(Number.isNaN(averageSpeedMs(0, 0))).toBe(false);
  });

  it('returns 0 for a negative distance -- a route length is never signed', () => {
    expect(averageSpeedMs(-500, 300)).toBe(0);
  });

  it('returns 0 for any non-finite argument', () => {
    expect(averageSpeedMs(NaN, 300)).toBe(0);
    expect(averageSpeedMs(1000, NaN)).toBe(0);
    expect(averageSpeedMs(Infinity, 300)).toBe(0);
    expect(averageSpeedMs(1000, Infinity)).toBe(0);
    expect(averageSpeedMs(-Infinity, -Infinity)).toBe(0);
  });

  it('matches a realistic session: 5 km in 25 minutes', () => {
    expect(averageSpeedMs(5000, 25 * 60)).toBeCloseTo(3.333, 3);
  });
});

describe('estimateActivityMet', () => {
  it('derives the MET from the session average speed', () => {
    // 5 km in 25 min -> 3.33 m/s -> the 3.1-3.6 running band.
    expect(estimateActivityMet('run', 5000, 25 * 60)).toBe(11.0);
    // 3 km walk in 40 min -> 1.25 m/s -> moderate walking.
    expect(estimateActivityMet('walk', 3000, 40 * 60)).toBe(3.5);
    // 20 km ride in an hour -> 5.56 m/s.
    expect(estimateActivityMet('cycle', 20000, 3600)).toBe(8.0);
  });

  it('separates a slow amble from a brisk march, which the old fixed MET did not', () => {
    const amble = estimateActivityMet('walk', 1500, 45 * 60); // 0.56 m/s
    const march = estimateActivityMet('walk', 5000, 45 * 60); // 1.85 m/s
    expect(amble).toBeLessThan(march);
    expect(amble).toBe(2.0);
    expect(march).toBe(6.3);
  });

  it('falls back to the moderate value when there is no usable speed', () => {
    // A treadmill or indoor-trainer session: duration but no GPS distance.
    expect(estimateActivityMet('walk', 0, 1800)).toBe(3.5);
    expect(estimateActivityMet('run', 0, 1800)).toBe(9.8);
    expect(estimateActivityMet('cycle', 0, 1800)).toBe(7.5);
  });

  it('falls back when the duration is missing too', () => {
    expect(estimateActivityMet('run', 0, 0)).toBe(9.8);
    expect(estimateActivityMet('run', 5000, 0)).toBe(9.8);
    expect(estimateActivityMet('cycle', -100, -100)).toBe(7.5);
  });

  it('falls back rather than producing NaN for non-finite input', () => {
    for (const type of TYPES) {
      for (const args of [
        [NaN, 1800],
        [1000, NaN],
        [Infinity, 1800],
        [1000, Infinity],
      ] as const) {
        const met = estimateActivityMet(type, args[0], args[1]);
        expect(Number.isFinite(met)).toBe(true);
        expect(met).toBeGreaterThan(0);
      }
    }
  });

  it('never returns zero or a negative MET for any plausible session', () => {
    for (const type of TYPES) {
      for (const distance of [0, 1, 500, 5000, 100000]) {
        for (const duration of [0, 1, 60, 3600, 86400]) {
          const met = estimateActivityMet(type, distance, duration);
          expect(met).toBeGreaterThan(0);
          expect(Number.isFinite(met)).toBe(true);
        }
      }
    }
  });

  it('agrees with the two pieces it composes', () => {
    const distance = 8000;
    const duration = 40 * 60;
    const speed = averageSpeedMs(distance, duration);
    expect(estimateActivityMet('run', distance, duration)).toBe(estimateMetFromSpeed('run', speed));
  });

  it('is unchanged by scaling distance and duration together', () => {
    // Same pace, twice as long -- MET is an intensity, not a total.
    expect(estimateActivityMet('run', 5000, 1500)).toBe(estimateActivityMet('run', 10000, 3000));
  });

  it('handles an unrecognised type without returning NaN', () => {
    const met = estimateActivityMet('swim' as CardioActivityType, 0, 1800);
    expect(Number.isFinite(met)).toBe(true);
    expect(met).toBeGreaterThan(0);
  });
});
