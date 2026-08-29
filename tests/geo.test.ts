import {
  haversineDistanceM,
  totalRouteDistanceM,
  formatPace,
  formatDistance,
  formatDuration,
  projectRoute,
} from '../src/utils/geo';
import { RoutePoint } from '../src/types';

function pt(latitude: number, longitude: number, secondsFromStart: number): RoutePoint {
  return { latitude, longitude, timestamp: 1_700_000_000_000 + secondsFromStart * 1000 };
}

describe('haversineDistanceM', () => {
  it('is zero for the same point', () => {
    expect(haversineDistanceM({ latitude: 51.5, longitude: -0.1 }, { latitude: 51.5, longitude: -0.1 })).toBe(0);
  });

  it('matches a known reference distance (London to Paris ~343 km)', () => {
    const london = { latitude: 51.5074, longitude: -0.1278 };
    const paris = { latitude: 48.8566, longitude: 2.3522 };
    const km = haversineDistanceM(london, paris) / 1000;
    expect(km).toBeGreaterThan(340);
    expect(km).toBeLessThan(346);
  });

  it('gives ~111 km per degree of latitude', () => {
    const d = haversineDistanceM({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 });
    expect(d / 1000).toBeCloseTo(111.19, 1);
  });

  it('is symmetric', () => {
    const a = { latitude: 40.0, longitude: -74.0 };
    const b = { latitude: 41.0, longitude: -73.0 };
    expect(haversineDistanceM(a, b)).toBeCloseTo(haversineDistanceM(b, a), 6);
  });
});

describe('totalRouteDistanceM', () => {
  it('is zero for an empty or single-point route', () => {
    expect(totalRouteDistanceM([])).toBe(0);
    expect(totalRouteDistanceM([pt(51.5, -0.1, 0)])).toBe(0);
  });

  it('sums consecutive segments of a plausible walk', () => {
    // ~11.1 m per 0.0001 degree of latitude; four steps at 10 s apart.
    const route = [
      pt(51.5, -0.1, 0),
      pt(51.5001, -0.1, 10),
      pt(51.5002, -0.1, 20),
      pt(51.5003, -0.1, 30),
    ];
    const d = totalRouteDistanceM(route);
    expect(d).toBeGreaterThan(30);
    expect(d).toBeLessThan(36);
  });

  it('rejects an implausible GPS jump instead of inflating the total', () => {
    const clean = [pt(51.5, -0.1, 0), pt(51.5001, -0.1, 10)];
    // Same walk, but with a 1-degree teleport (~111 km) in one second.
    const withJump = [pt(51.5, -0.1, 0), pt(52.5, -0.1, 1), pt(51.5001, -0.1, 10)];
    const jumpTotal = totalRouteDistanceM(withJump);
    expect(jumpTotal).toBeCloseTo(totalRouteDistanceM(clean), 0);
    expect(jumpTotal).toBeLessThan(100);
  });

  it('honours a higher speed ceiling for cycling', () => {
    // ~150 m covered in 10 s = 15 m/s: too fast for the running default,
    // fine for the cycling ceiling.
    const route = [pt(51.5, -0.1, 0), pt(51.50135, -0.1, 10)];
    expect(totalRouteDistanceM(route, 8)).toBe(0);
    expect(totalRouteDistanceM(route, 20)).toBeGreaterThan(140);
  });

  it('skips segments with a non-advancing timestamp rather than dividing by zero', () => {
    const route = [pt(51.5, -0.1, 5), pt(51.5001, -0.1, 5), pt(51.5002, -0.1, 4)];
    const d = totalRouteDistanceM(route);
    expect(Number.isFinite(d)).toBe(true);
    expect(d).toBe(0);
  });

  it('never returns a negative distance', () => {
    const route = [pt(51.5003, -0.1, 0), pt(51.5, -0.1, 30)];
    expect(totalRouteDistanceM(route)).toBeGreaterThanOrEqual(0);
  });
});

describe('formatPace', () => {
  it('renders running pace as mm:ss per km', () => {
    expect(formatPace(300, 'run')).toBe('5:00 /km');
    expect(formatPace(365, 'run')).toBe('6:05 /km');
  });

  it('zero-pads the seconds', () => {
    expect(formatPace(305, 'walk')).toBe('5:05 /km');
  });

  it('renders cycling as speed in km/h instead of pace', () => {
    // 120 s/km -> 30 km/h
    expect(formatPace(120, 'cycle')).toBe('30.0 km/h');
  });

  it('shows a placeholder rather than Infinity or NaN for no movement', () => {
    expect(formatPace(null, 'run')).toBe('--');
    expect(formatPace(0, 'run')).toBe('--');
    expect(formatPace(Number.POSITIVE_INFINITY, 'run')).toBe('--');
    expect(formatPace(NaN, 'cycle')).toBe('--');
    expect(formatPace(-10, 'run')).toBe('--');
  });
});

describe('formatDistance', () => {
  it('uses whole metres below a kilometre', () => {
    expect(formatDistance(0)).toBe('0 m');
    expect(formatDistance(999)).toBe('999 m');
    expect(formatDistance(450.6)).toBe('451 m');
  });

  it('switches to kilometres at 1000 m', () => {
    expect(formatDistance(1000)).toBe('1.0 km');
    expect(formatDistance(5432)).toBe('5.4 km');
  });
});

describe('formatDuration', () => {
  it('renders m:ss below an hour', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(59)).toBe('0:59');
    expect(formatDuration(605)).toBe('10:05');
  });

  it('renders h:mm:ss at or above an hour', () => {
    expect(formatDuration(3600)).toBe('1:00:00');
    expect(formatDuration(3725)).toBe('1:02:05');
  });

  it('clamps negatives to zero instead of rendering a negative clock', () => {
    expect(formatDuration(-5)).toBe('0:00');
  });
});

describe('projectRoute', () => {
  it('returns nothing for an empty route', () => {
    expect(projectRoute([], 300, 200)).toEqual([]);
  });

  it('keeps every projected point inside the viewport', () => {
    const route = [pt(51.5, -0.1, 0), pt(51.51, -0.09, 10), pt(51.505, -0.11, 20), pt(51.52, -0.08, 30)];
    const points = projectRoute(route, 300, 200, 20);
    expect(points).toHaveLength(route.length);
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(300);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(200);
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
    }
  });

  it('inverts latitude so north renders above south', () => {
    const route = [pt(51.5, -0.1, 0), pt(51.6, -0.1, 10)];
    const [south, north] = projectRoute(route, 300, 200);
    expect(north.y).toBeLessThan(south.y);
  });

  it('does not divide by zero when the route never moves', () => {
    const route = [pt(51.5, -0.1, 0), pt(51.5, -0.1, 10)];
    const points = projectRoute(route, 300, 200);
    for (const p of points) {
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
    }
  });

  it('preserves aspect ratio rather than stretching to fill', () => {
    // A route far wider than it is tall must not be stretched vertically.
    const route = [pt(51.5, -0.1, 0), pt(51.5001, 0.1, 10)];
    const points = projectRoute(route, 300, 300, 0);
    const spanX = Math.abs(points[1].x - points[0].x);
    const spanY = Math.abs(points[1].y - points[0].y);
    expect(spanX).toBeGreaterThan(spanY * 10);
  });
});
