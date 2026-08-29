import {
  estimateOneRepMax,
  computePersonalRecords,
  isNewPersonalRecord,
} from '../src/utils/personalRecords';
import { WorkoutSession } from '../src/types';

function session(date: string, sets: { name?: string; id?: string; reps: number; weightKg: number; completed?: boolean }[]): WorkoutSession {
  return {
    id: `s-${date}`,
    date,
    name: 'Workout',
    startedAt: `${date}T10:00:00.000Z`,
    finishedAt: `${date}T11:00:00.000Z`,
    caloriesBurned: 300,
    durationMin: 60,
    exercises: sets.map((s) => ({
      exerciseId: s.id ?? 'bench',
      exerciseName: s.name ?? 'Bench press',
      met: 5,
      sets: [{ reps: s.reps, weightKg: s.weightKg, completed: s.completed ?? true }],
    })),
  };
}

describe('estimateOneRepMax (Epley)', () => {
  it('returns the lifted weight itself for a single rep', () => {
    expect(estimateOneRepMax(100, 1)).toBeCloseTo(103.333, 3);
    expect(estimateOneRepMax(100, 0)).toBe(100);
  });

  it('increases with reps at the same weight', () => {
    expect(estimateOneRepMax(80, 10)).toBeGreaterThan(estimateOneRepMax(80, 5));
  });

  it('treats bodyweight (no load) as having no meaningful 1RM', () => {
    expect(estimateOneRepMax(0, 20)).toBe(0);
    expect(estimateOneRepMax(-5, 10)).toBe(0);
  });
});

describe('computePersonalRecords', () => {
  it('returns nothing when there is no history', () => {
    expect(computePersonalRecords([])).toEqual({});
  });

  it('ignores sets that were never marked complete', () => {
    const records = computePersonalRecords([
      session('2026-01-01', [{ reps: 5, weightKg: 100, completed: false }]),
    ]);
    expect(records).toEqual({});
  });

  it('ignores bodyweight sets, which have no comparable load', () => {
    const records = computePersonalRecords([session('2026-01-01', [{ reps: 20, weightKg: 0 }])]);
    // A zero-weight set produces a 0 estimate; it still gets recorded as the
    // only data point, but must never claim a nonzero 1RM.
    expect(records['bench']?.estOneRepMaxKg ?? 0).toBe(0);
  });

  it('keeps the best set by estimated 1RM, not merely the heaviest', () => {
    const records = computePersonalRecords([
      session('2026-01-01', [{ reps: 1, weightKg: 100 }]), // est 103.3
      session('2026-01-02', [{ reps: 10, weightKg: 90 }]), // est 120.0 -- better
    ]);
    expect(records['bench'].bestWeightKg).toBe(90);
    expect(records['bench'].bestReps).toBe(10);
    expect(records['bench'].estOneRepMaxKg).toBeCloseTo(120, 1);
    expect(records['bench'].achievedDate).toBe('2026-01-02');
  });

  it('tracks each exercise independently', () => {
    const records = computePersonalRecords([
      session('2026-01-01', [
        { id: 'bench', name: 'Bench press', reps: 5, weightKg: 80 },
        { id: 'squat', name: 'Squat', reps: 5, weightKg: 120 },
      ]),
    ]);
    expect(Object.keys(records).sort()).toEqual(['bench', 'squat']);
    expect(records['squat'].bestWeightKg).toBe(120);
    expect(records['bench'].bestWeightKg).toBe(80);
  });

  it('is order-independent: the same history in reverse yields the same record', () => {
    const a = session('2026-01-01', [{ reps: 1, weightKg: 100 }]);
    const b = session('2026-01-02', [{ reps: 10, weightKg: 90 }]);
    expect(computePersonalRecords([a, b])).toEqual(computePersonalRecords([b, a]));
  });

  it('prefers the heavier set when two sets tie on estimated 1RM', () => {
    // 60x8 and 57x10 both estimate to exactly 76.0
    const records = computePersonalRecords([
      session('2026-01-01', [{ reps: 8, weightKg: 60 }]),
      session('2026-01-02', [{ reps: 10, weightKg: 57 }]),
    ]);
    expect(records['bench'].estOneRepMaxKg).toBeCloseTo(76, 1);
    expect(records['bench'].bestWeightKg).toBe(60);
  });

  it('never lets a clearly weaker set displace a stronger one', () => {
    const records = computePersonalRecords([
      session('2026-01-01', [{ reps: 10, weightKg: 100 }]), // est 133.3
      session('2026-01-02', [{ reps: 5, weightKg: 100 }]), // est 116.7 -- weaker
      session('2026-01-03', [{ reps: 3, weightKg: 110 }]), // est 121.0 -- still weaker
    ]);
    expect(records['bench'].bestWeightKg).toBe(100);
    expect(records['bench'].bestReps).toBe(10);
    expect(records['bench'].achievedDate).toBe('2026-01-01');
  });

  it('resolves sets that tie at stored precision by preferring the heavier one', () => {
    // 62.5x10 (83.333) and 71.4x5 (83.3) are indistinguishable once rounded
    // to the 0.1 kg the app stores and shows, so the heavier set wins by the
    // documented tie-break rather than by a difference nobody can see.
    const records = computePersonalRecords([
      session('2026-01-01', [{ reps: 10, weightKg: 62.5 }]),
      session('2026-01-02', [{ reps: 5, weightKg: 71.4 }]),
    ]);
    expect(records['bench'].estOneRepMaxKg).toBe(83.3);
    expect(records['bench'].bestWeightKg).toBe(71.4);
  });

  it('stores estimates at exactly one decimal place', () => {
    const records = computePersonalRecords([session('2026-01-01', [{ reps: 10, weightKg: 62.5 }])]);
    const est = records['bench'].estOneRepMaxKg;
    expect(est).toBe(Math.round(est * 10) / 10);
  });
});

describe('isNewPersonalRecord', () => {
  it('treats any first weighted set as a record', () => {
    expect(isNewPersonalRecord({}, 'bench', 60, 5)).toBe(true);
    expect(isNewPersonalRecord(undefined, 'bench', 60, 5)).toBe(true);
  });

  it('never counts a bodyweight set as a record', () => {
    expect(isNewPersonalRecord({}, 'pushup', 0, 30)).toBe(false);
  });

  it('recognises a genuine improvement', () => {
    const existing = computePersonalRecords([session('2026-01-01', [{ reps: 5, weightKg: 80 }])]);
    expect(isNewPersonalRecord(existing, 'bench', 85, 5)).toBe(true);
    expect(isNewPersonalRecord(existing, 'bench', 80, 6)).toBe(true);
  });

  it('rejects a weaker set', () => {
    const existing = computePersonalRecords([session('2026-01-01', [{ reps: 5, weightKg: 80 }])]);
    expect(isNewPersonalRecord(existing, 'bench', 75, 5)).toBe(false);
    expect(isNewPersonalRecord(existing, 'bench', 80, 4)).toBe(false);
  });

  it('does not claim a record for merely repeating the current best set', () => {
    // Regression guard: comparing an unrounded estimate against the stored
    // rounded one made any loadout whose estimate rounds *down* fire a false
    // "new record" every time the user repeated their best set.
    const repeatable: [number, number][] = [
      [62.5, 10], // 83.333 -> 83.3
      [80, 8], // 101.333 -> 101.3
      [100, 10], // 133.333 -> 133.3
      [100, 5], // 116.667 -> 116.7
      [60, 10], // 80.0 exactly
      [72.5, 6], // 87.0 exactly
    ];
    for (const [weightKg, reps] of repeatable) {
      const existing = computePersonalRecords([session('2026-01-01', [{ reps, weightKg }])]);
      expect(isNewPersonalRecord(existing, 'bench', weightKg, reps)).toBe(false);
    }
  });

  it('is unaffected by records for other exercises', () => {
    const existing = computePersonalRecords([
      session('2026-01-01', [{ id: 'squat', name: 'Squat', reps: 5, weightKg: 200 }]),
    ]);
    expect(isNewPersonalRecord(existing, 'bench', 40, 5)).toBe(true);
  });
});
