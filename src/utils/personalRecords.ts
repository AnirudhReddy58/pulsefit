import { PersonalRecord, WorkoutSession } from '../types';

// Personal record tracking, derived entirely from logged sets -- there's no
// separate "PR" storage, it's just recomputed from workout history whenever
// it's needed. Keeps this in sync automatically with edits/deletes to past
// sessions instead of risking a stale cached record.

// Epley formula: a well-known way to estimate a one-rep max from a
// lower-rep set without actually testing it. It's a decent approximation in
// the ~1-10 rep range and gets shakier outside that, but it's the standard
// choice for this kind of estimate and doesn't require the user to ever do
// a true 1RM attempt.
export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (weightKg <= 0) return 0;
  return weightKg * (1 + reps / 30);
}

// Estimates are compared at the same precision they're stored and displayed
// at (one decimal). Comparing a raw estimate against an already-rounded
// stored one is subtly wrong in both directions: a loadout whose estimate
// rounds down would beat its own stored record on an identical repeat
// (reporting a "new record" for simply matching your best), and the
// equal-estimate tie-breaks below would almost never fire. Rounding first
// makes every comparison consistent.
function roundEstimate(value: number): number {
  return Math.round(value * 10) / 10;
}

export function computePersonalRecords(sessions: WorkoutSession[]): Record<string, PersonalRecord> {
  const records: Record<string, PersonalRecord> = {};

  for (const session of sessions) {
    for (const exercise of session.exercises) {
      for (const set of exercise.sets) {
        if (!set.completed) continue;
        const est = roundEstimate(estimateOneRepMax(set.weightKg, set.reps));
        const existing = records[exercise.exerciseId];

        const isBetter =
          !existing ||
          est > existing.estOneRepMaxKg ||
          (est === existing.estOneRepMaxKg && set.weightKg > existing.bestWeightKg) ||
          (est === existing.estOneRepMaxKg &&
            set.weightKg === existing.bestWeightKg &&
            set.reps > existing.bestReps) ||
          (est === existing.estOneRepMaxKg &&
            set.weightKg === existing.bestWeightKg &&
            set.reps === existing.bestReps &&
            session.date > existing.achievedDate);

        if (isBetter) {
          records[exercise.exerciseId] = {
            exerciseId: exercise.exerciseId,
            exerciseName: exercise.exerciseName,
            bestWeightKg: set.weightKg,
            bestReps: set.reps,
            estOneRepMaxKg: est,
            achievedDate: session.date,
          };
        }
      }
    }
  }

  return records;
}

// Whether logging this set would beat (or create) the stored record for the
// exercise. A bodyweight set (weightKg <= 0) never counts -- estimateOneRepMax
// returns 0 for those, so there's nothing meaningful to compare.
export function isNewPersonalRecord(
  existing: Record<string, PersonalRecord> | undefined,
  exerciseId: string,
  weightKg: number,
  reps: number
): boolean {
  const est = roundEstimate(estimateOneRepMax(weightKg, reps));
  if (est <= 0) return false;
  const current = existing?.[exerciseId];
  if (!current) return true;
  return est > current.estOneRepMaxKg;
}
