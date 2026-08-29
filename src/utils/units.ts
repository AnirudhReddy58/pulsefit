// Presentation-only unit formatting.
//
// Everything the app *stores* is metric -- kilograms, centimetres, metres,
// millilitres, seconds per kilometre -- and that never changes, whatever the
// user picked in their profile. Storing whatever unit the user happened to
// prefer at logging time would mean every historical entry needed its own
// unit tag, and a profile switch would silently rewrite months of data.
//
// So the imperial setting is purely a display concern, and it lives here in
// one place rather than being re-derived in each screen. The functions below
// only turn a metric number into a string for the UI; the two parse* helpers
// go the other way, converting what a user typed in their own units back into
// the metric value we persist.
//
// Nothing here is localised: the decimal separator is always '.', and the
// unit names are English abbreviations. That matches the rest of the app,
// which is English-only today.

export type UnitSystem = 'metric' | 'imperial';

const LB_PER_KG = 2.20462;
const CM_PER_INCH = 2.54;
const M_PER_MILE = 1609.344;
const M_PER_YARD = 0.9144;
const FL_OZ_PER_L = 33.814; // US fluid ounces, not imperial ones

// Placeholder for a value we can't render honestly (a missing pace, a NaN
// that leaked out of a division by zero). Showing "NaN kg" in the UI is
// worse than showing nothing.
const EMPTY = '--';

function isBadNumber(value: number | null | undefined): boolean {
  return value == null || typeof value !== 'number' || !isFinite(value);
}

// None of the quantities we format are signed -- a body weight, a height, a
// distance covered and a volume drunk are all >= 0. A negative here means a
// bug upstream, and clamping keeps it from rendering as "-3 m".
function clampNonNegative(value: number): number {
  return value > 0 ? value : 0;
}

// toFixed throws outside 0-100 digits, and more than a few decimals is
// meaningless for a bathroom-scale reading anyway.
function safeDecimals(decimals: number | undefined): number {
  if (decimals == null || !isFinite(decimals)) return 1;
  return Math.min(Math.max(Math.round(decimals), 0), 3);
}

export function formatWeight(kg: number, units: UnitSystem, opts?: { decimals?: number }): string {
  if (isBadNumber(kg)) return EMPTY;
  const decimals = safeDecimals(opts?.decimals);
  const value = clampNonNegative(kg);
  if (units === 'imperial') return `${(value * LB_PER_KG).toFixed(decimals)} lb`;
  return `${value.toFixed(decimals)} kg`;
}

export function formatHeight(cm: number, units: UnitSystem): string {
  if (isBadNumber(cm)) return EMPTY;
  const value = clampNonNegative(cm);
  if (units !== 'imperial') return `${Math.round(value)} cm`;

  // Round to whole inches *first*, then split into feet and inches. Doing it
  // the other way round (floor the feet, then round the leftover inches)
  // produces 5'12" for anything from 71.5 to 71.99 inches, because the
  // leftover rounds up to a full foot on its own.
  const totalInches = Math.round(value / CM_PER_INCH);
  const ft = Math.floor(totalInches / 12);
  const inch = totalInches % 12;
  return `${ft}'${inch}"`;
}

export function formatDistance(meters: number, units: UnitSystem): string {
  if (isBadNumber(meters)) return EMPTY;
  const value = clampNonNegative(meters);
  if (units === 'imperial') {
    // Yards below a mile: "0.3 mi" is a poor readout for a short walk, and
    // feet would run to four digits well before the switchover.
    if (value < M_PER_MILE) return `${Math.round(value / M_PER_YARD)} yd`;
    return `${(value / M_PER_MILE).toFixed(1)} mi`;
  }
  if (value < 1000) return `${Math.round(value)} m`;
  return `${(value / 1000).toFixed(1)} km`;
}

export function formatPace(secPerKm: number | null, units: UnitSystem): string {
  // A pace of zero or less isn't slow, it's missing -- it's what you get
  // before the first GPS fix lands, or when a session was stopped with no
  // distance recorded.
  if (isBadNumber(secPerKm) || (secPerKm as number) <= 0) return EMPTY;

  const perUnit = units === 'imperial' ? (secPerKm as number) * (M_PER_MILE / 1000) : (secPerKm as number);
  const totalSec = Math.round(perUnit);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  const suffix = units === 'imperial' ? '/mi' : '/km';
  return `${min}:${sec.toString().padStart(2, '0')} ${suffix}`;
}

export function formatSpeed(secPerKm: number | null, units: UnitSystem): string {
  if (isBadNumber(secPerKm) || (secPerKm as number) <= 0) return EMPTY;
  const kmh = 3600 / (secPerKm as number);
  if (units === 'imperial') return `${(kmh / (M_PER_MILE / 1000)).toFixed(1)} mph`;
  return `${kmh.toFixed(1)} km/h`;
}

export function formatVolume(ml: number, units: UnitSystem): string {
  if (isBadNumber(ml)) return EMPTY;
  const value = clampNonNegative(ml);
  // Fluid ounces all the way up: a daily water target lands around 80-100 of
  // them, which still reads fine, and nobody logs water by the gallon.
  if (units === 'imperial') return `${((value / 1000) * FL_OZ_PER_L).toFixed(1)} fl oz`;
  // Millilitres below a litre, for the same reason distances stay in metres:
  // a single glass shouldn't display as "0.2 L".
  if (value < 1000) return `${Math.round(value)} ml`;
  return `${(value / 1000).toFixed(1)} L`;
}

export function weightUnitLabel(units: UnitSystem): string {
  return units === 'imperial' ? 'lb' : 'kg';
}

// Imperial height input is a single inches field rather than a feet + inches
// pair -- parseHeightToCm expects that same unit back.
export function heightUnitLabel(units: UnitSystem): string {
  return units === 'imperial' ? 'in' : 'cm';
}

export function distanceUnitLabel(units: UnitSystem): string {
  return units === 'imperial' ? 'mi' : 'km';
}

export function parseWeightToKg(value: number, units: UnitSystem): number {
  if (isBadNumber(value)) return 0;
  const clamped = clampNonNegative(value);
  return units === 'imperial' ? clamped / LB_PER_KG : clamped;
}

export function parseHeightToCm(value: number, units: UnitSystem): number {
  if (isBadNumber(value)) return 0;
  const clamped = clampNonNegative(value);
  return units === 'imperial' ? clamped * CM_PER_INCH : clamped;
}
