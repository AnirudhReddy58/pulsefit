// Light and dark color palettes. Keys are identical across both so any
// screen can swap between them via ThemeContext without changing code.

export interface ColorPalette {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  accent: string;
  accentLight: string;
  blue: string;
  blueLight: string;
  purple: string;
  purpleLight: string;
  amber: string;
  amberLight: string;
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  white: string;
  black: string;
  danger: string;
  success: string;
  calorie: string;
  protein: string;
  carb: string;
  fat: string;
  water: string;
}

export const lightColors: ColorPalette = {
  primary: '#0BB783',
  primaryDark: '#089168',
  primaryLight: '#E3F8EF',
  accent: '#FF6B4A',
  accentLight: '#FFEDE7',
  blue: '#3E7BFA',
  blueLight: '#E8EFFF',
  purple: '#8B5CF6',
  purpleLight: '#F1EBFE',
  amber: '#F5A623',
  amberLight: '#FFF3E0',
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
  calorie: '#0BB783',
  protein: '#F5A623',
  carb: '#3E7BFA',
  fat: '#8B5CF6',
  water: '#3E7BFA',
};

export const darkColors: ColorPalette = {
  primary: '#22D3A0',
  primaryDark: '#0BB783',
  primaryLight: '#123328',
  accent: '#FF8566',
  accentLight: '#3A2119',
  blue: '#6C97FF',
  blueLight: '#182548',
  purple: '#A78BFA',
  purpleLight: '#281F45',
  amber: '#FBBF52',
  amberLight: '#3A2C10',
  background: '#0C0F13',
  surface: '#161A20',
  surfaceAlt: '#1F242B',
  border: '#2B313A',
  textPrimary: '#F3F5F7',
  textSecondary: '#AEB6C2',
  textTertiary: '#767F8C',
  white: '#FFFFFF',
  black: '#000000',
  danger: '#FF6B6E',
  success: '#22D3A0',
  calorie: '#22D3A0',
  protein: '#FBBF52',
  carb: '#6C97FF',
  fat: '#A78BFA',
  water: '#6C97FF',
};
