import { CardioActivityType, RoutePoint } from '../types';

// Geo/route math for GPS-tracked cardio activities. Everything here works
// off raw lat/lng points from expo-location -- there's no sensor fusion, no
// map-matching, no Kalman filtering. It's the kind of simple heuristic math
// a phone GPS chip can support on its own, not survey-grade positioning.

const EARTH_RADIUS_M = 6371000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

// Standard haversine great-circle distance between two lat/lng points, in
// meters.
export function haversineDistanceM(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_M * c;
}

// Sums haversine distance along a route, discarding points that could only
// be reached by exceeding maxSpeedMs.
//
// Why: phone GPS occasionally reports a wild jump -- a multipath reflection
// off a building, a brief loss/reacquire of signal -- that would otherwise
// register as an instant teleport and inflate the distance total by tens or
// hundreds of meters. Capping by plausible human speed is a blunt but cheap
// way to reject the worst of these artifacts without any real sensor fusion
// (no Kalman filter, no accelerometer cross-check). The default of 8 m/s
// (~28.8 km/h, well above a fast run) is generous for running/walking;
// callers should pass a higher ceiling (e.g. 20 m/s) for cycling, where
// legitimate speeds routinely exceed a runner's pace.
//
// Note the anchor: distance is measured from the last point we *accepted*,
// not simply from the previous point in the array. A single bad fix sits
// between two good ones, so comparing each point against its immediate
// predecessor would throw away the segment leaving the glitch as well as the
// one entering it, quietly losing the real distance covered around it.
// Holding the anchor drops only the offending point and bridges the gap.
export function totalRouteDistanceM(route: RoutePoint[], maxSpeedMs = 8): number {
  if (route.length < 2) return 0;
  let total = 0;
  let anchor = route[0];
  for (let i = 1; i < route.length; i++) {
    const curr = route[i];
    const dtSec = (curr.timestamp - anchor.timestamp) / 1000;
    if (dtSec <= 0) continue;
    const segmentM = haversineDistanceM(anchor, curr);
    const impliedSpeedMs = segmentM / dtSec;
    if (impliedSpeedMs > maxSpeedMs) continue; // likely a GPS jump artifact
    total += segmentM;
    anchor = curr;
  }
  return total;
}

// Formats a pace/speed figure for display. Running/walking read naturally
// as a pace (minutes:seconds per km); cycling reads naturally as a speed
// (km/h), so this converts for that case rather than showing an awkward
// "3:16 /km" figure for a bike ride.
export function formatPace(secPerKm: number | null, type: CardioActivityType): string {
  if (secPerKm == null || !isFinite(secPerKm) || secPerKm <= 0) return '--';

  if (type === 'cycle') {
    const kmh = 3600 / secPerKm;
    return `${kmh.toFixed(1)} km/h`;
  }

  const totalSec = Math.round(secPerKm);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')} /km`;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Combines route points recorded in the foreground with those the background
 * task buffered while the screen was locked.
 *
 * Both sources can see the same fix around the moment the app is backgrounded
 * or resumed, so points are deduplicated by timestamp and re-sorted. Without
 * that, the overlap gets counted twice and inflates the distance at exactly
 * the handover -- the one place a user would never think to check.
 */
export function mergeRoutePoints(foreground: RoutePoint[], background: RoutePoint[]): RoutePoint[] {
  const byTimestamp = new Map<number, RoutePoint>();
  for (const point of [...foreground, ...background]) {
    if (!point || !Number.isFinite(point.timestamp)) continue;
    if (!byTimestamp.has(point.timestamp)) byTimestamp.set(point.timestamp, point);
  }
  return [...byTimestamp.values()].sort((a, b) => a.timestamp - b.timestamp);
}

export interface ProjectedPoint {
  x: number;
  y: number;
}

// Min/max-scales a route's lat/lng points into a padded pixel viewport, the
// same projection technique LineChart.tsx uses for a 1D data series (map
// each value into [padding, dimension - padding] against the series' own
// min/max) but applied to two dimensions independently. Longitude maps to x,
// latitude to y (inverted, since screen y grows downward while latitude
// grows northward/upward). This is NOT a real map projection (no Mercator
// correction for longitude compression at latitude) -- for the short
// distances a single tracked activity covers, that distortion is
// negligible, so a plain linear scale is good enough for a glanceable route
// shape, not for precise measurement.
export function projectRoute(
  route: RoutePoint[],
  width: number,
  height: number,
  padding = 20
): ProjectedPoint[] {
  if (route.length === 0) return [];

  const lats = route.map((p) => p.latitude);
  const lngs = route.map((p) => p.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const latRange = maxLat - minLat || 1;
  const lngRange = maxLng - minLng || 1;

  const drawW = Math.max(width - padding * 2, 1);
  const drawH = Math.max(height - padding * 2, 1);

  // Keep the route's aspect ratio so it isn't stretched to fill a
  // rectangle -- scale both axes by whichever range is more constraining.
  const scale = Math.min(drawW / lngRange, drawH / latRange);
  const usedW = lngRange * scale;
  const usedH = latRange * scale;
  const offsetX = padding + (drawW - usedW) / 2;
  const offsetY = padding + (drawH - usedH) / 2;

  return route.map((p) => ({
    x: offsetX + (p.longitude - minLng) * scale,
    y: offsetY + (maxLat - p.latitude) * scale,
  }));
}
