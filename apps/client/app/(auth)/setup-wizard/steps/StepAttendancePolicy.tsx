import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Switch, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsPanel, OpsInput, OpsButton } from '@attendance/ui';
import type { PolicyData } from '../../../../stores/onboarding-store';

interface StepAttendancePolicyProps {
  initialData?: PolicyData | null;
  onComplete: (data: PolicyData) => void;
  onBack: () => void;
}

export function StepAttendancePolicy({
  initialData,
  onComplete,
  onBack,
}: StepAttendancePolicyProps) {
  const { t } = useTranslation();
  const [graceMinutesDefault, setGraceMinutesDefault] = useState(
    initialData?.graceMinutesDefault?.toString() ?? '15',
  );
  const [autoCheckoutAfterMinutes, setAutoCheckoutAfterMinutes] = useState(
    initialData?.autoCheckoutAfterMinutes?.toString() ?? '600',
  );
  const [duplicateWindowMinutes, setDuplicateWindowMinutes] = useState(
    initialData?.duplicateWindowMinutes?.toString() ?? '2',
  );
  const [offlineMaxAgeHours, setOfflineMaxAgeHours] = useState(
    initialData?.offlineMaxAgeHours?.toString() ?? '24',
  );

  const [mobileVerification, setMobileVerification] = useState(
    initialData?.mobileVerification ?? {
      requireDevice: true,
      requireBssid: true,
      requireLocation: true,
    },
  );

  const [webVerification, setWebVerification] = useState(
    initialData?.webVerification ?? {
      requireDevice: true,
      requireLocation: true,
      requireAppCheck: false,
    },
  );

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    const grace = parseInt(graceMinutesDefault, 10);
    if (isNaN(grace) || grace < 0) {
      newErrors.graceMinutesDefault = t(
        'wizard.steps.attendancePolicy.validation.gracePeriodInvalid',
      );
    }

    const autoCheckout = parseInt(autoCheckoutAfterMinutes, 10);
    if (isNaN(autoCheckout) || autoCheckout <= 0) {
      newErrors.autoCheckoutAfterMinutes = t(
        'wizard.steps.attendancePolicy.validation.autoCheckoutInvalid',
      );
    }

    const duplicate = parseInt(duplicateWindowMinutes, 10);
    if (isNaN(duplicate) || duplicate <= 0) {
      newErrors.duplicateWindowMinutes = t(
        'wizard.steps.attendancePolicy.validation.duplicateWindowInvalid',
      );
    }

    const offline = parseInt(offlineMaxAgeHours, 10);
    if (isNaN(offline) || offline <= 0) {
      newErrors.offlineMaxAgeHours = t(
        'wizard.steps.attendancePolicy.validation.offlineMaxAgeInvalid',
      );
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [
    graceMinutesDefault,
    autoCheckoutAfterMinutes,
    duplicateWindowMinutes,
    offlineMaxAgeHours,
    t,
  ]);

  const handleContinue = useCallback(() => {
    if (validate()) {
      onComplete({
        graceMinutesDefault: parseInt(graceMinutesDefault, 10),
        autoCheckoutAfterMinutes: parseInt(autoCheckoutAfterMinutes, 10),
        duplicateWindowMinutes: parseInt(duplicateWindowMinutes, 10),
        offlineMaxAgeHours: parseInt(offlineMaxAgeHours, 10),
        mobileVerification,
        webVerification,
      });
    }
  }, [
    validate,
    onComplete,
    graceMinutesDefault,
    autoCheckoutAfterMinutes,
    duplicateWindowMinutes,
    offlineMaxAgeHours,
    mobileVerification,
    webVerification,
  ]);

  const toggleMobileVerification = useCallback((key: keyof typeof mobileVerification) => {
    setMobileVerification((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const toggleWebVerification = useCallback((key: keyof typeof webVerification) => {
    setWebVerification((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const isValid =
    parseInt(graceMinutesDefault, 10) >= 0 &&
    parseInt(autoCheckoutAfterMinutes, 10) > 0 &&
    parseInt(duplicateWindowMinutes, 10) > 0 &&
    parseInt(offlineMaxAgeHours, 10) > 0;

  return (
    <OpsScreen scrollable>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('wizard.steps.attendancePolicy.title')}</Text>
          <Text style={styles.subtitle}>{t('wizard.steps.attendancePolicy.subtitle')}</Text>
        </View>

        <OpsPanel title={t('wizard.steps.attendancePolicy.gracePeriod.title')}>
          <View style={styles.formContent}>
            <OpsInput
              placeholder="15"
              value={graceMinutesDefault}
              onChangeText={(text) => {
                setGraceMinutesDefault(text.replace(/[^0-9]/g, ''));
                if (errors.graceMinutesDefault)
                  setErrors((prev) => ({ ...prev, graceMinutesDefault: '' }));
              }}
              errorText={errors.graceMinutesDefault}
              keyboardType="numeric"
              helperText={t('wizard.steps.attendancePolicy.gracePeriod.help')}
            />
          </View>
        </OpsPanel>

        <OpsPanel title={t('wizard.steps.attendancePolicy.autoCheckout.title')}>
          <View style={styles.formContent}>
            <OpsInput
              placeholder="600"
              value={autoCheckoutAfterMinutes}
              onChangeText={(text) => {
                setAutoCheckoutAfterMinutes(text.replace(/[^0-9]/g, ''));
                if (errors.autoCheckoutAfterMinutes)
                  setErrors((prev) => ({ ...prev, autoCheckoutAfterMinutes: '' }));
              }}
              errorText={errors.autoCheckoutAfterMinutes}
              keyboardType="numeric"
              helperText={t('wizard.steps.attendancePolicy.autoCheckout.help')}
            />
          </View>
        </OpsPanel>

        <OpsPanel title={t('wizard.steps.attendancePolicy.duplicateWindow.title')}>
          <View style={styles.formContent}>
            <OpsInput
              placeholder="2"
              value={duplicateWindowMinutes}
              onChangeText={(text) => {
                setDuplicateWindowMinutes(text.replace(/[^0-9]/g, ''));
                if (errors.duplicateWindowMinutes)
                  setErrors((prev) => ({ ...prev, duplicateWindowMinutes: '' }));
              }}
              errorText={errors.duplicateWindowMinutes}
              keyboardType="numeric"
              helperText={t('wizard.steps.attendancePolicy.duplicateWindow.help')}
            />
          </View>
        </OpsPanel>

        <OpsPanel title={t('wizard.steps.attendancePolicy.offlineMaxAge.title')}>
          <View style={styles.formContent}>
            <OpsInput
              placeholder="24"
              value={offlineMaxAgeHours}
              onChangeText={(text) => {
                setOfflineMaxAgeHours(text.replace(/[^0-9]/g, ''));
                if (errors.offlineMaxAgeHours)
                  setErrors((prev) => ({ ...prev, offlineMaxAgeHours: '' }));
              }}
              errorText={errors.offlineMaxAgeHours}
              keyboardType="numeric"
              helperText={t('wizard.steps.attendancePolicy.offlineMaxAge.help')}
            />
          </View>
        </OpsPanel>

        <OpsPanel title={t('wizard.steps.attendancePolicy.verification.title')}>
          <View style={styles.formContent}>
            <Text style={styles.verificationPlatform}>
              {t('wizard.steps.attendancePolicy.verification.mobile')}
            </Text>
            <View style={styles.verificationRow}>
              <Text style={styles.verificationLabel}>
                {t('wizard.steps.attendancePolicy.verification.requireDevice')}
              </Text>
              <Switch
                value={mobileVerification.requireDevice}
                onValueChange={() => toggleMobileVerification('requireDevice')}
                trackColor={{ false: '#E5E7EB', true: '#06B6D4' }}
                thumbColor={mobileVerification.requireDevice ? '#1A1A1A' : '#F4F3F4'}
              />
            </View>
            <View style={styles.verificationRow}>
              <Text style={styles.verificationLabel}>
                {t('wizard.steps.attendancePolicy.verification.requireBssid')}
              </Text>
              <Switch
                value={mobileVerification.requireBssid}
                onValueChange={() => toggleMobileVerification('requireBssid')}
                trackColor={{ false: '#E5E7EB', true: '#06B6D4' }}
                thumbColor={mobileVerification.requireBssid ? '#1A1A1A' : '#F4F3F4'}
              />
            </View>
            <View style={styles.verificationRow}>
              <Text style={styles.verificationLabel}>
                {t('wizard.steps.attendancePolicy.verification.requireLocation')}
              </Text>
              <Switch
                value={mobileVerification.requireLocation}
                onValueChange={() => toggleMobileVerification('requireLocation')}
                trackColor={{ false: '#E5E7EB', true: '#06B6D4' }}
                thumbColor={mobileVerification.requireLocation ? '#1A1A1A' : '#F4F3F4'}
              />
            </View>

            <View style={styles.verificationDivider} />

            <Text style={styles.verificationPlatform}>
              {t('wizard.steps.attendancePolicy.verification.web')}
            </Text>
            <View style={styles.verificationRow}>
              <Text style={styles.verificationLabel}>
                {t('wizard.steps.attendancePolicy.verification.requireDevice')}
              </Text>
              <Switch
                value={webVerification.requireDevice}
                onValueChange={() => toggleWebVerification('requireDevice')}
                trackColor={{ false: '#E5E7EB', true: '#06B6D4' }}
                thumbColor={webVerification.requireDevice ? '#1A1A1A' : '#F4F3F4'}
              />
            </View>
            <View style={styles.verificationRow}>
              <Text style={styles.verificationLabel}>
                {t('wizard.steps.attendancePolicy.verification.requireLocation')}
              </Text>
              <Switch
                value={webVerification.requireLocation}
                onValueChange={() => toggleWebVerification('requireLocation')}
                trackColor={{ false: '#E5E7EB', true: '#06B6D4' }}
                thumbColor={webVerification.requireLocation ? '#1A1A1A' : '#F4F3F4'}
              />
            </View>
            <View style={styles.verificationRow}>
              <Text style={styles.verificationLabel}>
                {t('wizard.steps.attendancePolicy.verification.requireAppCheck')}
              </Text>
              <Switch
                value={webVerification.requireAppCheck}
                onValueChange={() => toggleWebVerification('requireAppCheck')}
                trackColor={{ false: '#E5E7EB', true: '#06B6D4' }}
                thumbColor={webVerification.requireAppCheck ? '#1A1A1A' : '#F4F3F4'}
              />
            </View>
          </View>
        </OpsPanel>

        <View style={styles.actions}>
          <OpsButton
            label={t('wizard.back')}
            variant="ghost"
            onPress={onBack}
            style={styles.backButton}
          />
          <OpsButton
            label={t('wizard.next')}
            variant="primary"
            onPress={handleContinue}
            disabled={!isValid}
            style={styles.nextButton}
          />
        </View>
      </ScrollView>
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
    gap: 12,
  },
  verificationPlatform: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  verificationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  verificationLabel: {
    fontSize: 14,
    color: '#1A1A1A',
    flex: 1,
  },
  verificationDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 16,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    marginBottom: 24,
  },
  backButton: {
    flex: 1,
  },
  nextButton: {
    flex: 1,
  },
});
