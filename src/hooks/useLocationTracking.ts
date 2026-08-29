import { useCallback, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { RoutePoint } from '../types';
import { mergeRoutePoints } from '../utils/geo';
import {
  startBackgroundTracking,
  stopBackgroundTracking,
  drainBufferedPoints,
  clearBufferedPoints,
} from '../services/backgroundLocation';

// GPS tracking for the Activity screens.
//
// Tracking continues when the screen locks or the user switches away, which
// is not a nicety: people lock the phone and put it in a pocket the moment a
// run starts, and a foreground-only tracker silently records a few metres and
// calls it a 10K. That needs a registered background task (expo-task-manager)
// plus "always" location permission, both wired up below.
//
// Background permission is requested but never required. If the user grants
// only foreground access -- or declines the second prompt, which many people
// do -- tracking still works exactly as before while the app is open, and the
// screen says so rather than pretending the distance is complete.

export interface UseLocationTrackingResult {
  route: RoutePoint[];
  currentSpeedMs: number | null;
  isTracking: boolean;
  permissionDenied: boolean;
  /** False when only foreground access was granted, so a locked screen stops recording. */
  tracksInBackground: boolean;
  start: () => Promise<void>;
  stop: () => Promise<RoutePoint[]>;
  pause: () => void;
  resume: () => void;
}

export function useLocationTracking(): UseLocationTrackingResult {
  const [route, setRoute] = useState<RoutePoint[]>([]);
  const [currentSpeedMs, setCurrentSpeedMs] = useState<number | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [tracksInBackground, setTracksInBackground] = useState(false);

  // Mirror of `route` for synchronous access from stop() -- state updates
  // are async, but stop() needs to hand back the final array immediately.
  const routeRef = useRef<RoutePoint[]>([]);
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);

  const appendPoint = useCallback((location: Location.LocationObject) => {
    const point: RoutePoint = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      timestamp: location.timestamp,
      altitude: location.coords.altitude,
      speed: location.coords.speed,
    };
    routeRef.current = [...routeRef.current, point];
    setRoute(routeRef.current);
    setCurrentSpeedMs(location.coords.speed ?? null);
  }, []);

  const subscribe = useCallback(async (): Promise<boolean> => {
    try {
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 2000,
          distanceInterval: 5,
        },
        appendPoint
      );
      subscriptionRef.current = subscription;
      return true;
    } catch (err) {
      // Location services unavailable (simulator, disabled GPS, etc) --
      // degrade gracefully rather than crashing the screen.
      console.warn('[useLocationTracking] watchPositionAsync failed', err);
      return false;
    }
  }, [appendPoint]);

  const start = useCallback(async () => {
    routeRef.current = [];
    setRoute([]);
    setCurrentSpeedMs(null);
    setPermissionDenied(false);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermissionDenied(true);
        setIsTracking(false);
        return;
      }
    } catch (err) {
      console.warn('[useLocationTracking] requestForegroundPermissionsAsync failed', err);
      setPermissionDenied(true);
      setIsTracking(false);
      return;
    }

    // Asked separately and only after foreground was granted, which is what
    // both platforms require. A refusal is not an error -- it just means the
    // recording stops when the screen locks, and the UI says so.
    let background = false;
    try {
      const { status } = await Location.requestBackgroundPermissionsAsync();
      background = status === 'granted';
    } catch (err) {
      console.warn('[useLocationTracking] background permission unavailable', err);
    }
    // A stale buffer from an abandoned run must not bleed into this one.
    await clearBufferedPoints();

    // Only granted background access actually starts the task; the start
    // itself can still fail (battery manager, OEM restrictions), in which
    // case we quietly stay foreground-only.
    setTracksInBackground(background ? await startBackgroundTracking() : false);

    const ok = await subscribe();
    setIsTracking(ok);
  }, [subscribe]);

  /** Folds anything the background task recorded into the live route. */
  const absorbBackgroundPoints = useCallback(async () => {
    const buffered = await drainBufferedPoints();
    if (buffered.length === 0) return;
    routeRef.current = mergeRoutePoints(routeRef.current, buffered);
    setRoute(routeRef.current);
  }, []);

  const stop = useCallback(async (): Promise<RoutePoint[]> => {
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
    setIsTracking(false);

    // Drain before returning: whatever was recorded while the screen was off
    // is exactly the part the user would otherwise never see.
    await stopBackgroundTracking();
    await absorbBackgroundPoints();
    return routeRef.current;
  }, [absorbBackgroundPoints]);

  const pause = useCallback(() => {
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
    setIsTracking(false);
    stopBackgroundTracking();
  }, []);

  const resume = useCallback(() => {
    absorbBackgroundPoints();
    subscribe().then((ok) => setIsTracking(ok));
  }, [subscribe]);

  return {
    route,
    currentSpeedMs,
    isTracking,
    permissionDenied,
    tracksInBackground,
    start,
    stop,
    pause,
    resume,
  };
}
