import { Pedometer } from 'expo-sensors';

// Thin wrapper around expo-sensors' Pedometer module. Step counting
// reliability is very platform-dependent: iOS (CMPedometer, backed by the
// M-series coprocessor) is consistently good and supports historical
// queries up to 7 days back. Android step counting varies a lot by OEM --
// some devices have a dedicated step-counter hardware sensor and report
// reliably, others fall back to noisier accelerometer-derived estimates, and
// availability/behavior differs by manufacturer. Treat step counts as an
// estimate, not a precise measurement.

export type PedometerPermission = 'granted' | 'denied' | 'undetermined';

export async function isPedometerAvailable(): Promise<boolean> {
  try {
    return await Pedometer.isAvailableAsync();
  } catch (err) {
    console.warn('[pedometer] isAvailableAsync failed', err);
    return false;
  }
}

/**
 * Asks for step-counting permission, which Android genuinely requires.
 *
 * ACTIVITY_RECOGNITION became a runtime permission in Android 10, and
 * declaring it in the manifest is not enough on its own: without an explicit
 * grant the step sensor simply reports nothing. Worse, isAvailableAsync()
 * still answers true, because the hardware is there -- so skipping this call
 * gives you a pedometer that looks present and counts zero forever. iOS asks
 * for motion access the first time CoreMotion is touched, so calling this is
 * harmless there.
 */
export async function requestPedometerPermission(): Promise<PedometerPermission> {
  try {
    const current = await Pedometer.getPermissionsAsync();
    if (current.granted) return 'granted';
    if (!current.canAskAgain) return 'denied';

    const asked = await Pedometer.requestPermissionsAsync();
    if (asked.granted) return 'granted';
    return asked.canAskAgain ? 'undetermined' : 'denied';
  } catch (err) {
    // Platforms with no permission model at all (web) land here; treat that
    // as "nothing is blocking us" and let availability decide.
    console.warn('[pedometer] permission check failed', err);
    return 'granted';
  }
}

// Historical step count between `date` and now.
//
// This works on iOS, where CMPedometer keeps a rolling 7-day history the
// system records whether or not the app is running. It does NOT work on
// Android: expo-sensors' PedometerModule throws outright --
//   "Getting step count for date range is not supported on Android yet"
// -- so this returns null there, every time, and callers must treat null as
// "ask the live subscription instead" rather than as an error worth showing.
export async function getStepsSince(date: Date): Promise<number | null> {
  try {
    const result = await Pedometer.getStepCountAsync(date, new Date());
    return result.steps;
  } catch {
    // Expected on Android -- not worth logging on every screen focus.
    return null;
  }
}

/** Steps recorded so far today, or null where history isn't queryable. */
export async function getStepsToday(): Promise<number | null> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  return getStepsSince(startOfDay);
}

/**
 * Whether this platform can report a day's steps that were taken while the
 * app wasn't running.
 *
 * This is the honest dividing line for the whole feature. On iOS the answer
 * is yes, so the daily total is simply correct. On Android the answer is no:
 * the only source is a live subscription that starts counting at zero when
 * it attaches, so steps taken with the app closed are never seen. The UI uses
 * this to say so plainly rather than quietly showing an undercount as if it
 * were the truth. Reading Health Connect (the store Google Fit itself writes
 * to) is what would close that gap, and needs a native module.
 */
export async function supportsAllDayHistory(): Promise<boolean> {
  return (await getStepsToday()) !== null;
}

// Live step-count subscription -- the reliable cross-platform way to count
// steps during an in-progress activity, since it starts counting from 0 at
// subscribe time rather than depending on historical-range support. Caller
// is responsible for calling `.remove()` on the returned subscription when
// tracking stops or the screen unmounts.
export function watchStepCount(callback: (steps: number) => void) {
  return Pedometer.watchStepCount((result) => callback(result.steps));
}
