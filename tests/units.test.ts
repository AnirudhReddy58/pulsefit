import {
  UnitSystem,
  formatWeight,
  formatHeight,
  formatDistance,
  formatPace,
  formatSpeed,
  formatVolume,
  weightUnitLabel,
  heightUnitLabel,
  distanceUnitLabel,
  parseWeightToKg,
  parseHeightToCm,
} from '../src/utils/units';

const BOTH: UnitSystem[] = ['metric', 'imperial'];

describe('formatWeight', () => {
  it('renders metric kilograms to one decimal by default', () => {
    expect(formatWeight(72.5, 'metric')).toBe('72.5 kg');
    expect(formatWeight(72, 'metric')).toBe('72.0 kg');
  });

  it('converts to pounds for imperial', () => {
    // 72.5 * 2.20462 = 159.834...
    expect(formatWeight(72.5, 'imperial')).toBe('159.8 lb');
    expect(formatWeight(100, 'imperial')).toBe('220.5 lb');
  });

  it('honours a decimals override', () => {
    expect(formatWeight(72.46, 'metric', { decimals: 0 })).toBe('72 kg');
    expect(formatWeight(72.456, 'metric', { decimals: 2 })).toBe('72.46 kg');
  });

  it('survives a nonsense decimals value instead of throwing', () => {
    // toFixed throws outside 0-100 digits, so these must be clamped.
    expect(() => formatWeight(72.5, 'metric', { decimals: -3 })).not.toThrow();
    expect(() => formatWeight(72.5, 'metric', { decimals: 500 })).not.toThrow();
    expect(() => formatWeight(72.5, 'metric', { decimals: NaN })).not.toThrow();
    expect(formatWeight(72.5, 'metric', { decimals: -3 })).toBe('73 kg');
  });

  it('shows a placeholder for NaN and Infinity rather than "NaN kg"', () => {
    BOTH.forEach((u) => {
      expect(formatWeight(NaN, u)).toBe('--');
      expect(formatWeight(Infinity, u)).toBe('--');
      expect(formatWeight(-Infinity, u)).toBe('--');
    });
  });

  it('clamps a negative weight to zero', () => {
    expect(formatWeight(-5, 'metric')).toBe('0.0 kg');
    expect(formatWeight(-5, 'imperial')).toBe('0.0 lb');
  });

  it('handles zero', () => {
    expect(formatWeight(0, 'metric')).toBe('0.0 kg');
    expect(formatWeight(0, 'imperial')).toBe('0.0 lb');
  });
});

describe('formatHeight', () => {
  it('rounds to whole centimetres for metric', () => {
    expect(formatHeight(180, 'metric')).toBe('180 cm');
    expect(formatHeight(180.4, 'metric')).toBe('180 cm');
    expect(formatHeight(179.6, 'metric')).toBe('180 cm');
  });

  it('renders feet and inches for imperial', () => {
    expect(formatHeight(180, 'imperial')).toBe("5'11\"");
    expect(formatHeight(152.4, 'imperial')).toBe("5'0\""); // exactly 60 in
    expect(formatHeight(165, 'imperial')).toBe("5'5\"");
  });

  it('never renders 5\'12" -- 71.5 inches rolls up to 6\'0"', () => {
    const cm = 71.5 * 2.54; // 181.61
    expect(formatHeight(cm, 'imperial')).toBe("6'0\"");
  });

  it('never renders a 12-inch remainder at any height', () => {
    for (let cm = 100; cm <= 230; cm += 0.1) {
      const out = formatHeight(cm, 'imperial');
      expect(out).toMatch(/^\d+'(?:[0-9]|1[01])"$/);
    }
  });

  it('handles bad and negative input', () => {
    BOTH.forEach((u) => {
      expect(formatHeight(NaN, u)).toBe('--');
      expect(formatHeight(Infinity, u)).toBe('--');
    });
    expect(formatHeight(-10, 'metric')).toBe('0 cm');
    expect(formatHeight(-10, 'imperial')).toBe("0'0\"");
  });
});

describe('formatDistance', () => {
  it('uses metres below a kilometre and kilometres above', () => {
    expect(formatDistance(850, 'metric')).toBe('850 m');
    expect(formatDistance(999.4, 'metric')).toBe('999 m');
    expect(formatDistance(1000, 'metric')).toBe('1.0 km');
    expect(formatDistance(5400, 'metric')).toBe('5.4 km');
  });

  it('uses yards below a mile and miles above', () => {
    expect(formatDistance(850, 'imperial')).toBe('930 yd'); // 850 / 0.9144
    expect(formatDistance(5400, 'imperial')).toBe('3.4 mi'); // 5400 / 1609.344
  });

  it('switches unit exactly at the mile boundary', () => {
    expect(formatDistance(1609.343, 'imperial')).toMatch(/yd$/);
    expect(formatDistance(1609.344, 'imperial')).toBe('1.0 mi');
  });

  it('agrees with the metric reading at a known distance', () => {
    // A 5 km run is a shade over 3.1 miles.
    expect(formatDistance(5000, 'metric')).toBe('5.0 km');
    expect(formatDistance(5000, 'imperial')).toBe('3.1 mi');
  });

  it('handles zero, negatives and non-finite input', () => {
    expect(formatDistance(0, 'metric')).toBe('0 m');
    expect(formatDistance(0, 'imperial')).toBe('0 yd');
    expect(formatDistance(-500, 'metric')).toBe('0 m');
    BOTH.forEach((u) => {
      expect(formatDistance(NaN, u)).toBe('--');
      expect(formatDistance(Infinity, u)).toBe('--');
    });
  });
});

describe('formatPace', () => {
  it('renders minutes and seconds per kilometre', () => {
    expect(formatPace(330, 'metric')).toBe('5:30 /km');
    expect(formatPace(360, 'metric')).toBe('6:00 /km');
    expect(formatPace(65, 'metric')).toBe('1:05 /km');
  });

  it('converts to pace per mile for imperial', () => {
    // 330 s/km * 1.609344 = 531.08 s/mi -> 8:51
    expect(formatPace(330, 'imperial')).toBe('8:51 /mi');
  });

  it('is always slower per mile than per km for the same effort', () => {
    const km = formatPace(300, 'metric');
    const mi = formatPace(300, 'imperial');
    expect(km).toBe('5:00 /km');
    expect(mi).toBe('8:03 /mi');
  });

  it('zero-pads the seconds', () => {
    expect(formatPace(301, 'metric')).toBe('5:01 /km');
    expect(formatPace(3599, 'metric')).toBe('59:59 /km');
  });

  it('rolls a rounded 60 seconds into the next minute', () => {
    // 359.6 rounds to 360, which must read 6:00 and never 5:60.
    expect(formatPace(359.6, 'metric')).toBe('6:00 /km');
  });

  it('returns a placeholder for every unusable input', () => {
    BOTH.forEach((u) => {
      expect(formatPace(null, u)).toBe('--');
      expect(formatPace(0, u)).toBe('--');
      expect(formatPace(-30, u)).toBe('--');
      expect(formatPace(NaN, u)).toBe('--');
      expect(formatPace(Infinity, u)).toBe('--');
      expect(formatPace(-Infinity, u)).toBe('--');
    });
  });
});

describe('formatSpeed', () => {
  it('converts seconds per km into km/h', () => {
    expect(formatSpeed(120, 'metric')).toBe('30.0 km/h'); // 3600 / 120
    expect(formatSpeed(180, 'metric')).toBe('20.0 km/h');
  });

  it('converts to mph for imperial', () => {
    expect(formatSpeed(120, 'imperial')).toBe('18.6 mph'); // 30 / 1.609344
  });

  it('reads faster in km/h than mph for the same pace', () => {
    const kmh = parseFloat(formatSpeed(200, 'metric'));
    const mph = parseFloat(formatSpeed(200, 'imperial'));
    expect(kmh).toBeGreaterThan(mph);
    expect(kmh / mph).toBeCloseTo(1.609344, 2);
  });

  it('returns a placeholder for every unusable input', () => {
    BOTH.forEach((u) => {
      expect(formatSpeed(null, u)).toBe('--');
      expect(formatSpeed(0, u)).toBe('--');
      expect(formatSpeed(-1, u)).toBe('--');
      expect(formatSpeed(NaN, u)).toBe('--');
      expect(formatSpeed(Infinity, u)).toBe('--');
    });
  });
});

describe('formatVolume', () => {
  it('renders litres for metric above a litre', () => {
    expect(formatVolume(2500, 'metric')).toBe('2.5 L');
    expect(formatVolume(1000, 'metric')).toBe('1.0 L');
  });

  it('keeps millilitres for a single glass', () => {
    expect(formatVolume(250, 'metric')).toBe('250 ml');
    expect(formatVolume(0, 'metric')).toBe('0 ml');
  });

  it('renders US fluid ounces for imperial', () => {
    expect(formatVolume(2500, 'imperial')).toBe('84.5 fl oz'); // 2.5 * 33.814
    expect(formatVolume(250, 'imperial')).toBe('8.5 fl oz');
  });

  it('handles negatives and non-finite input', () => {
    expect(formatVolume(-100, 'metric')).toBe('0 ml');
    expect(formatVolume(-100, 'imperial')).toBe('0.0 fl oz');
    BOTH.forEach((u) => {
      expect(formatVolume(NaN, u)).toBe('--');
      expect(formatVolume(Infinity, u)).toBe('--');
    });
  });
});

describe('unit labels', () => {
  it('names the units for each system', () => {
    expect(weightUnitLabel('metric')).toBe('kg');
    expect(weightUnitLabel('imperial')).toBe('lb');
    expect(heightUnitLabel('metric')).toBe('cm');
    expect(heightUnitLabel('imperial')).toBe('in');
    expect(distanceUnitLabel('metric')).toBe('km');
    expect(distanceUnitLabel('imperial')).toBe('mi');
  });

  it('matches the suffix the corresponding formatter emits', () => {
    BOTH.forEach((u) => {
      expect(formatWeight(70, u).endsWith(weightUnitLabel(u))).toBe(true);
      expect(formatDistance(5000, u).endsWith(distanceUnitLabel(u))).toBe(true);
    });
    expect(formatHeight(180, 'metric').endsWith(heightUnitLabel('metric'))).toBe(true);
  });
});

describe('parsing user input back into metric storage', () => {
  it('passes metric input straight through', () => {
    expect(parseWeightToKg(72.5, 'metric')).toBe(72.5);
    expect(parseHeightToCm(180, 'metric')).toBe(180);
  });

  it('converts pounds and inches', () => {
    expect(parseWeightToKg(160, 'imperial')).toBeCloseTo(72.575, 3);
    expect(parseHeightToCm(71, 'imperial')).toBeCloseTo(180.34, 2);
  });

  it('round-trips through the formatter within display precision', () => {
    BOTH.forEach((u) => {
      const kg = 72.5;
      const shown = parseFloat(formatWeight(kg, u));
      expect(parseWeightToKg(shown, u)).toBeCloseTo(kg, 1);
    });
  });

  it('round-trips height for imperial through whole inches', () => {
    const cm = 180;
    const inches = Math.round(cm / 2.54);
    expect(parseHeightToCm(inches, 'imperial')).toBeCloseTo(cm, 0);
  });

  it('never returns NaN or a negative for junk input', () => {
    BOTH.forEach((u) => {
      expect(parseWeightToKg(NaN, u)).toBe(0);
      expect(parseWeightToKg(Infinity, u)).toBe(0);
      expect(parseWeightToKg(-20, u)).toBe(0);
      expect(parseHeightToCm(NaN, u)).toBe(0);
      expect(parseHeightToCm(-20, u)).toBe(0);
    });
  });

  it('keeps storage metric regardless of the display system', () => {
    // The same body, entered in either system, must persist as the same
    // kilogram figure -- this is the whole point of the parse helpers.
    const metric = parseWeightToKg(72.5, 'metric');
    const imperial = parseWeightToKg(72.5 * 2.20462, 'imperial');
    expect(imperial).toBeCloseTo(metric, 6);
  });
});
