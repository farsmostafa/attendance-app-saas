export const darkModeColors = {
  canvas: '#121212',
  canvasDark: '#0A0A0A',
  surface: '#1E1E1E',
  surfaceDark: '#2D2D2D',
  ink: '#F7F5F0',
  inkInverse: '#1A1A1A',
  teal: '#22D3EE',
  tealHover: '#67E8F9',
  tealPressed: '#06B6D4',
  blue: '#60A5FA',
  blueHover: '#93C5FD',
  bluePressed: '#3B82F6',
  amber: '#FBBF24',
  amberHover: '#FCD34D',
  amberPressed: '#F59E0B',
  red: '#F87171',
  redHover: '#FCA5A5',
  redPressed: '#EF4444',
  green: '#4ADE80',
  greenHover: '#86EFAC',
  greenPressed: '#22C55E',
  gray100: '#1F1F1F',
  gray200: '#2D2D2D',
  gray300: '#404040',
  gray400: '#6B7280',
  gray500: '#9CA3AF',
  gray600: '#D1D5DB',
  border: '#F7F5F0',
  borderLight: '#404040',
} as const;

export const darkModeShadows = {
  none: 'none',
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.3)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 2px 4px -2px rgba(0, 0, 0, 0.4)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.5), 0 4px 6px -4px rgba(0, 0, 0, 0.5)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.6), 0 8px 10px -6px rgba(0, 0, 0, 0.6)',
  brutal: '4px 4px 0 0 #F7F5F0',
  brutalSm: '2px 2px 0 0 #F7F5F0',
} as const;

export type DarkModeColorKey = keyof typeof darkModeColors;
export type DarkModeShadowKey = keyof typeof darkModeShadows;

export function getDarkModeColor(colorName: string): string {
  return darkModeColors[colorName as DarkModeColorKey] ?? colorName;
}

export function getDarkModeShadow(shadowName: string): string {
  return darkModeShadows[shadowName as DarkModeShadowKey] ?? shadowName;
}

export const darkModeOverrides = {
  input: {
    backgroundColor: '#2D2D2D',
    borderColor: '#404040',
    textColor: '#F7F5F0',
    placeholderColor: '#6B7280',
  },
  card: {
    backgroundColor: '#1E1E1E',
    borderColor: '#404040',
  },
  button: {
    primaryBackground: '#22D3EE',
    primaryText: '#121212',
    secondaryBackground: '#2D2D2D',
    secondaryText: '#F7F5F0',
  },
  modal: {
    overlayBackground: 'rgba(0, 0, 0, 0.8)',
    contentBackground: '#1E1E1E',
  },
  table: {
    headerBackground: '#2D2D2D',
    rowBackground: '#1E1E1E',
    rowAltBackground: '#252525',
    borderColor: '#404040',
  },
} as const;

export function applyThemeTokens<T extends Record<string, unknown>>(
  baseTokens: T,
  isDark: boolean,
): T {
  if (!isDark) return baseTokens;

  return baseTokens;
}
