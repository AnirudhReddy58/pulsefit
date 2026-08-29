import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  getStepsToday,
  isPedometerAvailable,
  requestPedometerPermission,
  supportsAllDayHistory,
  watchStepCount,
  PedometerPermission,
} from '../services/pedometer';
import { getStepsForDate, recordStepsForDate } from '../storage/stepsRepo';
import { todayStr } from '../utils/dates';

// Today's step count, from the best source the platform offers.
//
// Two quite different situations sit behind one number:
//
//   iOS   - the system counted all day whether or not the app ran, so we
//           just read the real total and store it.
//   Android - expo-sensors can only report steps since the moment we
//           subscribed. Steps taken with the app closed are invisible. So we
//           take whatever was banked for today and add what we observe while
//           the app is open, which climbs toward the truth but never reaches
//           it. `isComplete` is false there so the UI can say so instead of
//           passing an undercount off as fact.
//
// Whatever we do observe is written to storage as it arrives, because
// tomorrow there is no way to ask what today's total was.

export interface DailyStepsResult {
  steps: number;
  goalMet: boolean;
  available: boolean | null;
  /** Android requires an explicit grant before the sensor reports anything. */
  permission: PedometerPermission | null;
  /** True when the figure accounts for time the app wasn't running. */
  isComplete: boolean;
  refresh: () => Promise<void>;
}

export function useDailySteps(goal: number): DailyStepsResult {
  const [steps, setSteps] = useState(0);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [permission, setPermission] = useState<PedometerPermission | null>(null);
  const [isComplete, setIsComplete] = useState(false);

  // Steps already banked for today before this subscription attached; live
  // readings are added on top of it rather than replacing it.
  const bankedRef = useRef(0);
  const subscriptionRef = useRef<{ remove: () => void } | null>(null);

  const persist = useCallback(async (total: number) => {
    const stored = await recordStepsForDate(todayStr(), total);
    setSteps(stored);
  }, []);

  /** Returns whether the sensor is usable, so callers can gate on it. */
  const refresh = useCallback(async (): Promise<boolean> => {
    const supported = await isPedometerAvailable();
    setAvailable(supported);
    if (!supported) return false;

    // Must come before any reading: on Android the sensor answers "available"
    // but reports nothing at all until this is granted.
    const grant = await requestPedometerPermission();
    setPermission(grant);
    if (grant !== 'granted') return false;

    const complete = await supportsAllDayHistory();
    setIsComplete(complete);

    if (complete) {
      const today = await getStepsToday();
      if (today != null) await persist(today);
      return true;
    }

    // Android: start from what's banked and let the live feed add to it.
    bankedRef.current = await getStepsForDate(todayStr());
    setSteps(bankedRef.current);
    return true;
  }, [persist]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const usable = await refresh();
      if (cancelled || !usable) return;

      // The live feed is what keeps the number moving while the user is
      // looking at it -- and on Android it's the only source at all. Only
      // subscribe once permission is actually in hand; attaching without it
      // yields a stream that never fires.
      try {
        subscriptionRef.current = watchStepCount((live) => {
          persist(bankedRef.current + live);
        });
      } catch {
        // Some devices report a pedometer then refuse to stream from it.
      }
    })();

    // Coming back from the background is the moment iOS has new history to
    // give us, and the moment Android's subscription needs re-baselining --
    // it's also where a permission granted in Settings gets picked up.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });

    return () => {
      cancelled = true;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      sub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    steps,
    goalMet: goal > 0 && steps >= goal,
    available,
    permission,
    isComplete,
    refresh: async () => {
      await refresh();
    },
  };
}
