import { I18nManager, Platform } from 'react-native';

export function useRTL(): { isRTL: boolean; direction: 'rtl' | 'ltr' } {
  const isRTL = I18nManager.isRTL;

  return {
    isRTL,
    direction: isRTL ? 'rtl' : 'ltr',
  };
}

export function getRTLStyles(): { textAlign: 'left' | 'right' } {
  const isRTL = I18nManager.isRTL;
  return {
    textAlign: isRTL ? 'right' : 'left',
  };
}

export function getLogicalSpacing(side: 'start' | 'end', value: number): Record<string, number> {
  if (Platform.OS === 'web') {
    if (side === 'start') {
      return { marginInlineStart: value };
    }
    return { marginInlineEnd: value };
  }

  const isRTL = I18nManager.isRTL;
  if (side === 'start') {
    return { [isRTL ? 'marginRight' : 'marginLeft']: value };
  }
  return { [isRTL ? 'marginLeft' : 'marginRight']: value };
}

export function getLogicalPadding(side: 'start' | 'end', value: number): Record<string, number> {
  if (Platform.OS === 'web') {
    if (side === 'start') {
      return { paddingInlineStart: value };
    }
    return { paddingInlineEnd: value };
  }

  const isRTL = I18nManager.isRTL;
  if (side === 'start') {
    return { [isRTL ? 'paddingRight' : 'paddingLeft']: value };
  }
  return { [isRTL ? 'paddingLeft' : 'paddingRight']: value };
}

export type RTLDirection = 'rtl' | 'ltr';
