import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsPanel, OpsInput, OpsButton, OpsNotice } from '@attendance/ui';
import { collectWifiEvidence } from '../../../../services/evidence-collection';
import type { WifiNodeData } from '../../../../stores/onboarding-store';

interface StepFirstWifiProps {
  initialData?: WifiNodeData | null;
  onComplete: (data: WifiNodeData) => void;
  onBack: () => void;
}

const BSSID_REGEX = /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/;

export function StepFirstWifi({ initialData, onComplete, onBack }: StepFirstWifiProps) {
  const { t } = useTranslation();
  const [bssid, setBssid] = useState(initialData?.bssid ?? '');
  const [label, setLabel] = useState(initialData?.label ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isCapturingWifi, setIsCapturingWifi] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);

  const formatBssid = useCallback((value: string): string => {
    const cleaned = value.toUpperCase().replace(/[^0-9A-F]/g, '');
    const parts: string[] = [];
    for (let i = 0; i < cleaned.length && i < 12; i += 2) {
      parts.push(cleaned.slice(i, i + 2));
    }
    return parts.join(':');
  }, []);

  const handleBssidChange = useCallback(
    (value: string) => {
      const formatted = formatBssid(value);
      setBssid(formatted);
      if (errors.bssid) setErrors((prev) => ({ ...prev, bssid: '' }));
    },
    [formatBssid, errors.bssid],
  );

  const handleCaptureWifi = useCallback(async () => {
    if (Platform.OS === 'web') {
      setCaptureError('Wi-Fi scanning is not available on web');
      return;
    }

    setIsCapturingWifi(true);
    setCaptureError(null);

    try {
      const result = await collectWifiEvidence();

      if (!result || !result.isAvailable || !result.bssid) {
        setCaptureError(t('wizard.captureFailed'));
        return;
      }

      setBssid(result.bssid.toUpperCase());
      if (!label) {
        setLabel('Main Wi-Fi');
      }
    } catch {
      setCaptureError(t('wizard.captureFailed'));
    } finally {
      setIsCapturingWifi(false);
    }
  }, [t, label]);

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!bssid.trim()) {
      newErrors.bssid = t('wizard.steps.firstWifi.validation.bssidRequired');
    } else if (!BSSID_REGEX.test(bssid)) {
      newErrors.bssid = t('wizard.steps.firstWifi.validation.bssidInvalid');
    }

    if (!label.trim()) {
      newErrors.label = t('wizard.steps.firstWifi.validation.labelRequired');
    } else if (label.trim().length < 2) {
      newErrors.label = t('wizard.steps.firstWifi.validation.labelMin');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [bssid, label, t]);

  const handleContinue = useCallback(() => {
    if (validate()) {
      onComplete({
        bssid: bssid.toUpperCase(),
        label: label.trim(),
      });
    }
  }, [validate, onComplete, bssid, label]);

  const isValid = bssid.trim().length > 0 && BSSID_REGEX.test(bssid) && label.trim().length >= 2;

  return (
    <OpsScreen scrollable>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('wizard.steps.firstWifi.title')}</Text>
          <Text style={styles.subtitle}>{t('wizard.steps.firstWifi.subtitle')}</Text>
        </View>

        <OpsPanel title="">
          <View style={styles.formContent}>
            <View style={styles.assistedSection}>
              <Text style={styles.sectionLabel}>{t('wizard.steps.firstWifi.assisted')}</Text>
              <Text style={styles.sectionHelp}>{t('wizard.steps.firstWifi.assistedHelp')}</Text>

              {isCapturingWifi ? (
                <View style={styles.capturingContainer}>
                  <ActivityIndicator size="small" color="#06B6D4" />
                  <Text style={styles.capturingText}>{t('wizard.capturing')}</Text>
                </View>
              ) : (
                <OpsButton
                  label={t('wizard.useMyWifi')}
                  variant="secondary"
                  onPress={handleCaptureWifi}
                  disabled={Platform.OS === 'web'}
                />
              )}

              {Platform.OS === 'web' && (
                <Text style={styles.webWarning}>{t('wizard.steps.firstWifi.assistedHelp')}</Text>
              )}

              {captureError && (
                <OpsNotice type="warning" message={captureError} style={styles.notice} />
              )}
            </View>

            <View style={styles.dividerContainer}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>{t('wizard.enterManually')}</Text>
              <View style={styles.divider} />
            </View>

            <OpsInput
              label={t('wizard.steps.firstWifi.bssid')}
              placeholder={t('wizard.steps.firstWifi.bssidPlaceholder')}
              value={bssid}
              onChangeText={handleBssidChange}
              errorText={errors.bssid}
              autoCapitalize="characters"
              autoCorrect={false}
              helperText={t('wizard.steps.firstWifi.bssidHelp')}
              required
            />

            <OpsInput
              label={t('wizard.steps.firstWifi.label')}
              placeholder={t('wizard.steps.firstWifi.labelPlaceholder')}
              value={label}
              onChangeText={(text) => {
                setLabel(text);
                if (errors.label) setErrors((prev) => ({ ...prev, label: '' }));
              }}
              errorText={errors.label}
              helperText={t('wizard.steps.firstWifi.labelHelp')}
              required
            />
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
  assistedSection: {
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 12,
    color: '#1A1A1A',
    marginBottom: 4,
    fontWeight: '500',
  },
  sectionHelp: {
    fontSize: 12,
    color: '#999999',
    marginBottom: 12,
  },
  capturingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  capturingText: {
    fontSize: 14,
    color: '#666666',
  },
  webWarning: {
    fontSize: 12,
    color: '#999999',
    marginTop: 8,
    fontStyle: 'italic',
  },
  notice: {
    marginTop: 8,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    fontSize: 12,
    color: '#999999',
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
  backButton: {
    flex: 1,
  },
  nextButton: {
    flex: 1,
  },
});
