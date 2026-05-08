import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsPanel, OpsInput, OpsButton, OpsNotice } from '@attendance/ui';
import { collectLocationEvidence } from '../../../../services/evidence-collection';
import type { BranchData } from '../../../../stores/onboarding-store';

interface StepFirstBranchProps {
  initialData?: BranchData | null;
  onComplete: (data: BranchData) => void;
  onBack: () => void;
}

const TIMEZONES = [
  'Africa/Cairo',
  'Africa/Riyadh',
  'Asia/Dubai',
  'Asia/Kuwait',
  'Asia/Qatar',
  'Asia/Bahrain',
  'Asia/Amman',
  'Asia/Beirut',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
];

export function StepFirstBranch({ initialData, onComplete, onBack }: StepFirstBranchProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(initialData?.name ?? '');
  const [address, setAddress] = useState(initialData?.address ?? '');
  const [latitude, setLatitude] = useState<number | null>(initialData?.latitude ?? null);
  const [longitude, setLongitude] = useState<number | null>(initialData?.longitude ?? null);
  const [geofenceRadius, setGeofenceRadius] = useState(
    initialData?.geofenceRadiusMeters?.toString() ?? '100',
  );
  const [timezone, setTimezone] = useState(initialData?.timezone ?? 'Africa/Cairo');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isCapturingLocation, setIsCapturingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const handleCaptureLocation = useCallback(async () => {
    setIsCapturingLocation(true);
    setLocationError(null);

    try {
      const result = await collectLocationEvidence();

      if (result.error || !result.location) {
        setLocationError(result.error ?? t('wizard.captureFailed'));
        return;
      }

      setLatitude(result.location.lat);
      setLongitude(result.location.lng);
    } catch {
      setLocationError(t('wizard.captureFailed'));
    } finally {
      setIsCapturingLocation(false);
    }
  }, [t]);

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = t('wizard.steps.firstBranch.validation.nameRequired');
    } else if (name.trim().length < 2) {
      newErrors.name = t('wizard.steps.firstBranch.validation.nameMin');
    }

    if (!address.trim()) {
      newErrors.address = t('wizard.steps.firstBranch.validation.addressRequired');
    }

    const radius = parseInt(geofenceRadius, 10);
    if (isNaN(radius) || radius <= 0) {
      newErrors.geofenceRadius = t('wizard.steps.firstBranch.validation.radiusPositive');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [name, address, geofenceRadius, t]);

  const handleContinue = useCallback(() => {
    if (validate()) {
      onComplete({
        name: name.trim(),
        address: address.trim(),
        latitude,
        longitude,
        geofenceRadiusMeters: parseInt(geofenceRadius, 10),
        timezone,
      });
    }
  }, [validate, onComplete, name, address, latitude, longitude, geofenceRadius, timezone]);

  const hasLocation = latitude !== null && longitude !== null;
  const isValid =
    name.trim().length >= 2 && address.trim().length > 0 && parseInt(geofenceRadius, 10) > 0;

  return (
    <OpsScreen scrollable>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('wizard.steps.firstBranch.title')}</Text>
          <Text style={styles.subtitle}>{t('wizard.steps.firstBranch.subtitle')}</Text>
        </View>

        <OpsPanel title="">
          <View style={styles.formContent}>
            <OpsInput
              label={t('wizard.steps.firstBranch.branchName')}
              placeholder={t('wizard.steps.firstBranch.branchNamePlaceholder')}
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
              }}
              errorText={errors.name}
              autoCapitalize="words"
              required
            />

            <OpsInput
              label={t('wizard.steps.firstBranch.address')}
              placeholder={t('wizard.steps.firstBranch.addressPlaceholder')}
              value={address}
              onChangeText={(text) => {
                setAddress(text);
                if (errors.address) setErrors((prev) => ({ ...prev, address: '' }));
              }}
              errorText={errors.address}
              multiline
              numberOfLines={2}
              required
            />

            <View style={styles.locationSection}>
              <Text style={styles.sectionLabel}>{t('wizard.steps.firstBranch.location')}</Text>

              {isCapturingLocation ? (
                <View style={styles.capturingContainer}>
                  <ActivityIndicator size="small" color="#06B6D4" />
                  <Text style={styles.capturingText}>{t('wizard.capturing')}</Text>
                </View>
              ) : (
                <View style={styles.locationButtons}>
                  <OpsButton
                    label={hasLocation ? t('wizard.captured') : t('wizard.useMyLocation')}
                    variant={hasLocation ? 'secondary' : 'primary'}
                    size="sm"
                    onPress={handleCaptureLocation}
                    disabled={isCapturingLocation}
                  />
                  {hasLocation && (
                    <Text style={styles.locationText}>
                      {t('wizard.steps.firstBranch.locationSet', {
                        lat: latitude?.toFixed(6),
                        lng: longitude?.toFixed(6),
                      })}
                    </Text>
                  )}
                </View>
              )}

              {locationError && (
                <OpsNotice type="warning" message={locationError} style={styles.notice} />
              )}
            </View>

            <OpsInput
              label={t('wizard.steps.firstBranch.radius')}
              placeholder="100"
              value={geofenceRadius}
              onChangeText={(text) => {
                setGeofenceRadius(text.replace(/[^0-9]/g, ''));
                if (errors.geofenceRadius) setErrors((prev) => ({ ...prev, geofenceRadius: '' }));
              }}
              errorText={errors.geofenceRadius}
              keyboardType="numeric"
              helperText={t('wizard.steps.firstBranch.radiusHelp')}
            />

            <View style={styles.timezoneSection}>
              <Text style={styles.sectionLabel}>{t('wizard.steps.firstBranch.timezone')}</Text>
              <View style={styles.timezoneGrid}>
                {TIMEZONES.map((tz) => (
                  <OpsButton
                    key={tz}
                    label={tz.split('/').pop()?.replace('_', ' ') ?? tz}
                    variant={timezone === tz ? 'primary' : 'ghost'}
                    size="sm"
                    onPress={() => setTimezone(tz)}
                    style={styles.timezoneButton}
                  />
                ))}
              </View>
              <Text style={styles.helperText}>{t('wizard.steps.firstBranch.timezoneHelp')}</Text>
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
  sectionLabel: {
    fontSize: 12,
    color: '#1A1A1A',
    marginBottom: 8,
    fontWeight: '500',
  },
  locationSection: {
    marginVertical: 8,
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
  locationButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  locationText: {
    fontSize: 12,
    color: '#22C55E',
    flex: 1,
  },
  notice: {
    marginTop: 8,
  },
  timezoneSection: {
    marginTop: 8,
  },
  timezoneGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timezoneButton: {
    marginBottom: 0,
  },
  helperText: {
    fontSize: 12,
    color: '#999999',
    marginTop: 8,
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
