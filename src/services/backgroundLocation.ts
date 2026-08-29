import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { RoutePoint } from '../types';
import { readCollection, writeCollection } from '../storage/db';

// Keeps recording a run after the screen locks.
//
// The background task runs in its own JavaScript context with no access to
// React state, so it cannot hand points to the hook directly. Instead it
// appends them to storage, and the foreground drains that buffer when it
// comes back. Storage is the only channel the two contexts share.
//
// Everything here is defensive on purpose. Background location is the part of
// the stack most likely to be unavailable -- permission refused, OEM battery
// manager killing tasks, a simulator with no location services -- and none of
// those may take the app down mid-run. Every failure path falls back to
// foreground-only tracking, which still works.

export const LOCATION_TASK = 'pulsefit-background-location';

// Deliberately not in STORAGE_KEYS: this is a transient hand-off buffer
// between two JS contexts, not user data, and it must never end up in a
// backup.
const BUFFER_KEY = '@pulsefit/bg_route_buffer';

function toRoutePoint(location: Location.LocationObject): RoutePoint {
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    timestamp: location.timestamp,
    altitude: location.coords.altitude,
    speed: location.coords.speed,
  };
}

// Must be registered at module scope, before the task ever fires -- the OS
// can start this task without the app's UI existing at all.
TaskManager.defineTask(LOCATION_TASK, async ({ data, error }: any) => {
  if (error) {
    console.warn('[backgroundLocation] task error', error);
    return;
  }
  const locations: Location.LocationObject[] = data?.locations ?? [];
  if (locations.length === 0) return;

  try {
    const buffered = await readCollection<RoutePoint>(BUFFER_KEY);
    await writeCollection(BUFFER_KEY, [...buffered, ...locations.map(toRoutePoint)]);
  } catch (err) {
    // Losing a few background points is survivable; throwing out of a
    // background task is not.
    console.warn('[backgroundLocation] could not buffer points', err);
  }
});

export async function startBackgroundTracking(): Promise<boolean> {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) return true;

    await Location.startLocationUpdatesAsync(LOCATION_TASK, {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 3000,
      distanceInterval: 5,
      // Android kills background location without an ongoing notification,
      // and showing one is also the honest thing to do: the user can see at
      // a glance that their location is still being recorded.
      foregroundService: {
        notificationTitle: 'PulseFit is tracking your activity',
        notificationBody: 'Tap to return to your workout.',
      },
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
    });
    return true;
  } catch (err) {
    console.warn('[backgroundLocation] could not start, falling back to foreground', err);
    return false;
  }
}

export async function stopBackgroundTracking(): Promise<void> {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK);
    }
  } catch (err) {
    console.warn('[backgroundLocation] could not stop cleanly', err);
  }
}

/** Returns everything the background task recorded and empties the buffer. */
export async function drainBufferedPoints(): Promise<RoutePoint[]> {
  try {
    const buffered = await readCollection<RoutePoint>(BUFFER_KEY);
    if (buffered.length > 0) await writeCollection<RoutePoint>(BUFFER_KEY, []);
    return buffered;
  } catch (err) {
    console.warn('[backgroundLocation] could not drain buffer', err);
    return [];
  }
}

export async function clearBufferedPoints(): Promise<void> {
  try {
    await writeCollection<RoutePoint>(BUFFER_KEY, []);
  } catch {
    // Nothing useful to do; a stale buffer is deduped on merge anyway.
  }
}

// mergeRoutePoints lives in utils/geo.ts with the rest of the route maths.
// It's pure, and keeping it out of this module means it can be tested without
// standing up mocks for the native location and task-manager packages.
