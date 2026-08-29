import { CardioActivityType } from '../types';

// Speed-derived MET (metabolic equivalent) values for cardio sessions.
//
// The tracking screen used to hold one fixed MET per activity type, so a
// gentle amble and a brisk march burned identically. The numbers below come
// from the Compendium of Physical Activities, which publishes separate MET
// values per speed band, so at least the pace the user actually held feeds
// into the estimate.
//
// Be clear about what this is: population-average bands, not a measurement of
// this person. Real energy cost depends on body composition, gradient,
// surface, wind, load carried and how trained the person is -- two people at
// the same pace can differ by a good margin, and the same person differs
// between a flat towpath and a hilly trail. A heart-rate signal would improve
// this materially, and it's the obvious next step if the app ever pairs with
// a chest strap or a watch; speed alone is simply the best input a phone with
// GPS has on its own.
//
// Bands are open at the top: the last entry covers everything above its
// threshold, so an implausibly fast GPS reading saturates at a sane ceiling
// instead of extrapolating off the end of the table.

interface SpeedBand {
  /** Inclusive lower bound, m/s. */
  minSpeedMs: number;
  met: number;
}

const SPEED_BANDS: Record<CardioActivityType, SpeedBand[]> = {
  walk: [
    { minSpeedMs: 0, met: 2.0 }, // strolling
    { minSpeedMs: 0.9, met: 2.8 },
    { minSpeedMs: 1.2, met: 3.5 }, // ~4.3 km/h, the usual "moderate" walk
    { minSpeedMs: 1.34, met: 4.3 },
    { minSpeedMs: 1.56, met: 5.0 },
    { minSpeedMs: 1.79, met: 6.3 }, // very brisk / power walk
  ],
  run: [
    { minSpeedMs: 0, met: 6.0 }, // jog-shuffle, or a run diluted by walk breaks
    { minSpeedMs: 2.2, met: 8.3 },
    { minSpeedMs: 2.7, met: 9.8 },
    { minSpeedMs: 3.1, met: 11.0 },
    { minSpeedMs: 3.6, met: 12.8 },
    { minSpeedMs: 4.2, met: 14.5 },
    { minSpeedMs: 4.8, met: 16.0 }, // ~5:47/mile and faster, all one band
  ],
  cycle: [
    { minSpeedMs: 0, met: 4.0 }, // leisure pace, flat
    { minSpeedMs: 3.6, met: 6.8 },
    { minSpeedMs: 5.1, met: 8.0 },
    { minSpeedMs: 6.7, met: 10.0 },
    { minSpeedMs: 8.5, met: 12.0 },
    { minSpeedMs: 10.7, met: 15.8 }, // racing pace
  ],
};

// Used when there's no usable speed at all -- a treadmill session, a ride
// logged with GPS off, or a stopped-too-early recording with no distance.
// These are the middle-of-the-road values the screen used before, which is
// still a better answer than zero calories burned.
const MODERATE_MET: Record<CardioActivityType, number> = {
  walk: 3.5,
  run: 9.8,
  cycle: 7.5,
};

function bandsFor(type: CardioActivityType): SpeedBand[] {
  // Walking is the conservative default for anything unrecognised: it's the
  // lowest-intensity table, so an unexpected type can't inflate a burn.
  return SPEED_BANDS[type] ?? SPEED_BANDS.walk;
}

export function estimateMetFromSpeed(type: CardioActivityType, speedMs: number): number {
  const bands = bandsFor(type);

  // A NaN or negative speed means the distance/duration feeding it was
  // garbage, so fall to the bottom band rather than inventing intensity.
  // Infinity needs no special case: it clears every threshold and saturates
  // at the top band, same as any absurdly fast fix.
  if (typeof speedMs !== 'number' || Number.isNaN(speedMs) || speedMs <= 0) return bands[0].met;

  let met = bands[0].met;
  for (const band of bands) {
    if (speedMs >= band.minSpeedMs) met = band.met;
    else break;
  }
  return met;
}

// Plain average speed over the whole session, including any time spent
// stopped at traffic lights -- there's no moving-time filter here, so a
// stop-heavy city route reads slower than it felt.
export function averageSpeedMs(distanceM: number, durationSec: number): number {
  if (!isFinite(distanceM) || !isFinite(durationSec)) return 0;
  if (durationSec <= 0 || distanceM <= 0) return 0;
  return distanceM / durationSec;
}

export function estimateActivityMet(
  type: CardioActivityType,
  distanceM: number,
  durationSec: number
): number {
  const speed = averageSpeedMs(distanceM, durationSec);
  if (speed <= 0) return MODERATE_MET[type] ?? MODERATE_MET.walk;
  return estimateMetFromSpeed(type, speed);
}
