import { useCallback, useEffect, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { readObject, writeObject } from '../storage/db';
import { STORAGE_KEYS } from '../storage/keys';

// Countdown timer for resting between sets. The default duration is
// remembered across sessions (AsyncStorage), but each timer run can be
// nudged up/down or skipped without changing that saved default.

const DEFAULT_REST_SECONDS = 90;

export const REST_PRESETS = [30, 45, 60, 90, 120, 180];

export function useRestTimer() {
  const [defaultSeconds, setDefaultSeconds] = useState(DEFAULT_REST_SECONDS);
  const [remaining, setRemaining] = useState<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    readObject<number>(STORAGE_KEYS.restTimerSeconds).then((saved) => {
      if (saved && saved > 0) setDefaultSeconds(saved);
    });
  }, []);

  const clearTick = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => clearTick, [clearTick]);

  const start = useCallback(
    (seconds?: number) => {
      clearTick();
      setRemaining(seconds ?? defaultSeconds);
      intervalRef.current = setInterval(() => {
        setRemaining((r) => {
          if (r == null) return r;
          if (r <= 1) {
            clearTick();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            return 0;
          }
          return r - 1;
        });
      }, 1000);
    },
    [clearTick, defaultSeconds]
  );

  const addTime = useCallback((deltaSeconds: number) => {
    setRemaining((r) => (r == null ? r : Math.max(0, r + deltaSeconds)));
  }, []);

  const skip = useCallback(() => {
    clearTick();
    setRemaining(null);
  }, [clearTick]);

  const setDefault = useCallback((seconds: number) => {
    setDefaultSeconds(seconds);
    writeObject(STORAGE_KEYS.restTimerSeconds, seconds).catch(() => {});
  }, []);

  // Auto-dismiss the banner shortly after hitting zero rather than lingering
  // on "0:00" forever.
  useEffect(() => {
    if (remaining === 0) {
      const t = setTimeout(() => setRemaining(null), 1500);
      return () => clearTimeout(t);
    }
  }, [remaining]);

  return { remaining, defaultSeconds, start, addTime, skip, setDefault };
}
