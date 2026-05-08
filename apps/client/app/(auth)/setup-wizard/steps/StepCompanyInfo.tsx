import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsPanel, OpsInput, OpsButton, OpsNotice } from '@attendance/ui';
import type { CompanyInfoData } from '../../../../stores/onboarding-store';

interface StepCompanyInfoProps {
  initialData?: CompanyInfoData | null;
  onComplete: (data: CompanyInfoData) => void;
  onSkip: () => void;
}

export function StepCompanyInfo({ initialData, onComplete, onSkip }: StepCompanyInfoProps) {
  const { t } = useTranslation();
  const [companyName, setCompanyName] = useState(initialData?.companyName ?? '');
  const [slug, setSlug] = useState(initialData?.slug ?? '');
  const [defaultLocale, setDefaultLocale] = useState<'en' | 'ar'>(
    initialData?.defaultLocale ?? 'en',
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isDirty, setIsDirty] = useState(false);

  const slugify = useCallback((name: string): string => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }, []);

  const handleNameChange = useCallback(
    (name: string) => {
      setCompanyName(name);
      setSlug(slugify(name));
      setIsDirty(true);
      if (errors.companyName) {
        setErrors((prev) => ({ ...prev, companyName: '' }));
      }
    },
    [slugify, errors.companyName],
  );

  const handleSlugChange = useCallback(
    (value: string) => {
      const formatted = value.toLowerCase().replace(/[^a-z0-9-]/g, '');
      setSlug(formatted);
      setIsDirty(true);
      if (errors.slug) {
        setErrors((prev) => ({ ...prev, slug: '' }));
      }
    },
    [errors.slug],
  );

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!companyName.trim()) {
      newErrors.companyName = t('wizard.steps.companyInfo.validation.companyNameRequired');
    } else if (companyName.trim().length < 2) {
      newErrors.companyName = t('wizard.steps.companyInfo.validation.companyNameMin');
    }

    if (!slug.trim()) {
      newErrors.slug = t('wizard.steps.companyInfo.validation.slugRequired');
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      newErrors.slug = t('wizard.steps.companyInfo.validation.slugInvalid');
    } else if (slug.length < 2) {
      newErrors.slug = t('wizard.steps.companyInfo.validation.slugMin');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [companyName, slug, t]);

  const handleContinue = useCallback(() => {
    if (validate()) {
      onComplete({
        companyName: companyName.trim(),
        slug: slug.trim().toLowerCase(),
        defaultLocale,
      });
    }
  }, [validate, onComplete, companyName, slug, defaultLocale]);

  const isValid =
    companyName.trim().length >= 2 &&
    slug.trim().length >= 2 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

  return (
    <OpsScreen scrollable>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('wizard.steps.companyInfo.title')}</Text>
          <Text style={styles.subtitle}>{t('wizard.steps.companyInfo.subtitle')}</Text>
        </View>

        <OpsPanel title="">
          <View style={styles.formContent}>
            <OpsInput
              label={t('wizard.steps.companyInfo.companyName')}
              placeholder={t('wizard.steps.companyInfo.companyNamePlaceholder')}
              value={companyName}
              onChangeText={handleNameChange}
              errorText={errors.companyName}
              autoCapitalize="words"
              autoCorrect={false}
              required
            />

            <View style={styles.slugContainer}>
              <Text style={styles.slugLabel}>{t('wizard.steps.companyInfo.slug')}</Text>
              <View style={styles.slugInputRow}>
                <Text style={styles.slugPrefix}>attendance.app/</Text>
                <View style={styles.slugInputWrapper}>
                  <OpsInput
                    placeholder={t('wizard.steps.companyInfo.slugPlaceholder')}
                    value={slug}
                    onChangeText={handleSlugChange}
                    errorText={errors.slug}
                    autoCapitalize="none"
                    autoCorrect={false}
                    containerStyle={styles.slugInputField}
                  />
                </View>
              </View>
              <Text style={styles.helperText}>{t('wizard.steps.companyInfo.slugHelp')}</Text>
            </View>

            <View style={styles.localeContainer}>
              <Text style={styles.localeLabel}>{t('wizard.steps.companyInfo.locale')}</Text>
              <View style={styles.localeOptions}>
                <View style={styles.localeOption}>
                  <Switch
                    value={defaultLocale === 'en'}
                    onValueChange={() => setDefaultLocale('en')}
                    trackColor={{ false: '#E5E7EB', true: '#06B6D4' }}
                    thumbColor={defaultLocale === 'en' ? '#1A1A1A' : '#F4F3F4'}
                  />
                  <Text style={styles.localeOptionText}>
                    🇬🇧 {t('wizard.steps.companyInfo.localeEn')}
                  </Text>
                </View>
                <View style={styles.localeOption}>
                  <Switch
                    value={defaultLocale === 'ar'}
                    onValueChange={() => setDefaultLocale('ar')}
                    trackColor={{ false: '#E5E7EB', true: '#06B6D4' }}
                    thumbColor={defaultLocale === 'ar' ? '#1A1A1A' : '#F4F3F4'}
                  />
                  <Text style={styles.localeOptionText}>
                    🇸🇦 {t('wizard.steps.companyInfo.localeAr')}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </OpsPanel>

        <View style={styles.actions}>
          <OpsButton
            label={t('wizard.skip')}
            variant="ghost"
            onPress={onSkip}
            style={styles.skipButton}
          />
          <OpsButton
            label={t('wizard.save')}
            variant="primary"
            onPress={handleContinue}
            disabled={!isValid || !isDirty}
            style={styles.continueButton}
          />
        </View>
      </View>
    </OpsScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: 24,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666666',
  },
  formContent: {
    gap: 16,
  },
  slugContainer: {
    marginBottom: 16,
  },
  slugLabel: {
    fontSize: 12,
    color: '#1A1A1A',
    marginBottom: 4,
    fontWeight: '500',
  },
  slugInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  slugPrefix: {
    fontSize: 14,
    color: '#666666',
    flexShrink: 0,
  },
  slugInputWrapper: {
    flex: 1,
  },
  slugInputField: {
    marginBottom: 0,
  },
  helperText: {
    fontSize: 12,
    color: '#999999',
    marginTop: 4,
  },
  localeContainer: {
    marginTop: 8,
  },
  localeLabel: {
    fontSize: 12,
    color: '#1A1A1A',
    marginBottom: 8,
    fontWeight: '500',
  },
  localeOptions: {
    flexDirection: 'row',
    gap: 16,
  },
  localeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  localeOptionText: {
    fontSize: 14,
    color: '#1A1A1A',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  skipButton: {
    flex: 1,
  },
  continueButton: {
    flex: 1,
  },
});
