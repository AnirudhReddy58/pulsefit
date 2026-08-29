import { getWorkoutSessionsForDate } from '../storage/workoutRepo';
import { getCardioActivitiesForDate } from '../storage/cardioRepo';
import { getCircuitSessions } from '../storage/circuitRepo';

// Single source of truth for "how much did I burn on this date".
//
// This exists because the burn figure was being assembled independently on
// each screen, and they disagreed. Home counted only strength sessions, so a
// 10 km run showed up in the Activity tab and in the weekly summary while
// Home still said 0 kcal burned -- and once circuit training was added it was
// invisible everywhere except its own history. Numbers that contradict each
// other are worse than numbers that are merely approximate: the user can
// forgive an estimate, but not an app that disagrees with itself.
//
// Every screen that reports burned energy should go through here, so adding a
// future source (an imported wearable workout, say) updates all of them at
// once instead of one more time per screen.

export interface DailyEnergy {
  /** Strength training, from logged workout sessions. */
  strength: number;
  /** GPS-tracked runs, walks and rides. */
  cardio: number;
  /** Circuit / interval sessions. */
  circuit: number;
  /** What every screen should display. */
  total: number;
}

export async function getDailyEnergy(date: string): Promise<DailyEnergy> {
  const [sessions, activities, circuits] = await Promise.all([
    getWorkoutSessionsForDate(date),
    getCardioActivitiesForDate(date),
    getCircuitSessions(),
  ]);

  const strength = sessions.reduce((sum, s) => sum + (s.caloriesBurned || 0), 0);
  const cardio = activities.reduce((sum, a) => sum + (a.caloriesBurned || 0), 0);
  const circuit = circuits
    .filter((c) => c.date === date)
    .reduce((sum, c) => sum + (c.caloriesBurned || 0), 0);

  return { strength, cardio, circuit, total: strength + cardio + circuit };
}
