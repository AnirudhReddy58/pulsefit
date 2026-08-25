// PulseFit design system.
// Visual reference points: MyFitnessPal (diary density & macro rings),
// Google Fit (calm hero metrics + soft cards), Nike Training Club (bold
// workout cards, high-contrast CTA buttons), Strava (clean data typography).

export const colors = {
  // Brand
  primary: '#0BB783', // vibrant health green (energy, freshness)
  primaryDark: '#089168',
  primaryLight: '#E3F8EF',
  accent: '#FF6B4A', // warm coral for calories / energy accents
  accentLight: '#FFEDE7',
  blue: '#3E7BFA', // water / hydration
  blueLight: '#E8EFFF',
  purple: '#8B5CF6', // workouts
  purpleLight: '#F1EBFE',
  amber: '#F5A623', // protein / warnings
  amberLight: '#FFF3E0',

  // Neutrals
  background: '#F7F8FA',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F3F5',
  border: '#E7EAEE',
  textPrimary: '#12161C',
  textSecondary: '#5C6470',
  textTertiary: '#9AA2AC',
  white: '#FFFFFF',
  black: '#000000',
  danger: '#E5484D',
  success: '#0BB783',

  // Macro-specific accent colors (used consistently across rings/bars)
  calorie: '#0BB783',
  protein: '#F5A623',
  carb: '#3E7BFA',
  fat: '#8B5CF6',
  water: '#3E7BFA',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
};

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
};

export const typography = {
  display: { fontSize: 32, fontWeight: '800' as const, letterSpacing: -0.5 },
  h1: { fontSize: 24, fontWeight: '800' as const, letterSpacing: -0.3 },
  h2: { fontSize: 19, fontWeight: '700' as const, letterSpacing: -0.2 },
  h3: { fontSize: 16, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodyMedium: { fontSize: 15, fontWeight: '600' as const },
  small: { fontSize: 13, fontWeight: '400' as const },
  smallMedium: { fontSize: 13, fontWeight: '600' as const },
  tiny: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.3 },
};

export const shadow = {
  card: {
    shadowColor: '#12161C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  raised: {
    shadowColor: '#12161C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
};

export const theme = { colors, spacing, radius, typography, shadow };
export type Theme = typeof theme;
