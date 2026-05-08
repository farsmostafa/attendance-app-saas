import { useCallback, useMemo } from 'react';
import i18n from 'i18next';

export interface I18nContext {
  locale: string;
  direction: 'ltr' | 'rtl';
  setLocale: (locale: string) => void;
  t: (key: string, options?: Record<string, unknown>) => string;
}

export function useI18n(): I18nContext {
  const locale = i18n.language;

  const direction = useMemo((): 'ltr' | 'rtl' => {
    return locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  const setLocale = useCallback((newLocale: string) => {
    i18n.changeLanguage(newLocale);
  }, []);

  const t = useCallback((key: string, options?: Record<string, unknown>): string => {
    return i18n.t(key, options);
  }, []);

  return useMemo(() => ({ locale, direction, setLocale, t }), [locale, direction, setLocale, t]);
}

export function getDirection(locale: string): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export function getLocale(): string {
  return i18n.language;
}
