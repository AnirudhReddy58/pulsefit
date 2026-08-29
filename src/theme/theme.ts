// PulseFit design system.
// Visual reference points: MyFitnessPal (diary density & macro rings),
// Google Fit (calm hero metrics + soft cards), Nike Training Club (bold
// workout cards, high-contrast CTA buttons), Strava (clean data typography).
//
// Color VALUES now live in ./palettes.ts (light + dark) and are consumed via
// the useTheme() hook in ./ThemeContext.tsx so the UI can switch themes at
// runtime. `colors` below is kept only as a light-mode fallback for the rare
// call site outside a component (e.g. a non-React util); screens/components
// should always prefer `const { colors } = useTheme()`.
import { lightColors } from './palettes';

export const colors = lightColors;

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
