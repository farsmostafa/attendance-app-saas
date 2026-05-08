export const colors = {
  canvas: '#F7F5F0',
  canvasDark: '#1A1A1A',
  surface: '#FFFFFF',
  surfaceDark: '#2A2A2A',
  ink: '#1A1A1A',
  inkInverse: '#F7F5F0',
  teal: '#06B6D4',
  tealHover: '#0891B2',
  tealPressed: '#0E7490',
  blue: '#3B82F6',
  blueHover: '#2563EB',
  bluePressed: '#1D4ED8',
  amber: '#F59E0B',
  amberHover: '#D97706',
  amberPressed: '#B45309',
  red: '#EF4444',
  redHover: '#DC2626',
  redPressed: '#B91C1C',
  green: '#22C55E',
  greenHover: '#16A34A',
  greenPressed: '#15803D',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  border: '#1A1A1A',
  borderLight: '#D1D5DB',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
  '4xl': 64,
} as const;

export const borderRadius = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
} as const;

export const borderWidth = {
  none: 0,
  sm: 1,
  md: 2,
  lg: 3,
  xl: 4,
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
} as const;

export const fontWeight = {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const shadow = {
  none: 'none',
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
  brutal: '4px 4px 0 0 #1A1A1A',
  brutalSm: '2px 2px 0 0 #1A1A1A',
} as const;

export const touchTarget = {
  minimum: 44,
  comfortable: 48,
} as const;

export const typography = {
  heading: {
    xl: { fontSize: fontSize['4xl'], fontWeight: fontWeight.bold, lineHeight: 44 },
    lg: { fontSize: fontSize['3xl'], fontWeight: fontWeight.bold, lineHeight: 38 },
    md: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, lineHeight: 32 },
    sm: { fontSize: fontSize.xl, fontWeight: fontWeight.semibold, lineHeight: 28 },
  },
  body: {
    lg: { fontSize: fontSize.lg, fontWeight: fontWeight.normal, lineHeight: 28 },
    md: { fontSize: fontSize.md, fontWeight: fontWeight.normal, lineHeight: 24 },
    sm: { fontSize: fontSize.sm, fontWeight: fontWeight.normal, lineHeight: 20 },
    xs: { fontSize: fontSize.xs, fontWeight: fontWeight.normal, lineHeight: 16 },
  },
  label: {
    md: { fontSize: fontSize.md, fontWeight: fontWeight.medium, lineHeight: 24 },
    sm: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, lineHeight: 20 },
  },
} as const;

export type ColorKey = keyof typeof colors;
export type SpacingKey = keyof typeof spacing;
export type BorderRadiusKey = keyof typeof borderRadius;
export type FontSizeKey = keyof typeof fontSize;
