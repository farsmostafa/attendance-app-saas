import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsPanel, OpsInput, OpsButton } from '@attendance/ui';
import type { ShiftData } from '../../../../stores/onboarding-store';

interface StepFirstShiftProps {
  initialData?: ShiftData | null;
  onComplete: (data: ShiftData) => void;
  onBack: () => void;
}

export function StepFirstShift({ initialData, onComplete, onBack }: StepFirstShiftProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(initialData?.name ?? '');
  const [startTime, setStartTime] = useState(() => {
    if (initialData?.shiftStartTime) {
      return new Date(`1970-01-01T${initialData.shiftStartTime}`);
    }
    return new Date('1970-01-01T09:00:00');
  });
  const [endTime, setEndTime] = useState(() => {
    if (initialData?.shiftEndTime) {
      return new Date(`1970-01-01T${initialData.shiftEndTime}`);
    }
    return new Date('1970-01-01T17:00:00');
  });
  const [graceMinutes, setGraceMinutes] = useState(initialData?.graceMinutes?.toString() ?? '15');
  const [autoCheckoutMinutes, setAutoCheckoutMinutes] = useState(
    initialData?.autoCheckoutAfterMinutes?.toString() ?? '600',
  );
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const formatTime = (date: Date): string => {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = t('wizard.steps.firstShift.validation.nameRequired');
    } else if (name.trim().length < 2) {
      newErrors.name = t('wizard.steps.firstShift.validation.nameMin');
    }

    if (!startTime) {
      newErrors.startTime = t('wizard.steps.firstShift.validation.startTimeRequired');
    }

    if (!endTime) {
      newErrors.endTime = t('wizard.steps.firstShift.validation.endTimeRequired');
    } else if (endTime <= startTime) {
      newErrors.endTime = t('wizard.steps.firstShift.validation.endAfterStart');
    }

    const grace = parseInt(graceMinutes, 10);
    if (isNaN(grace) || grace < 0) {
      newErrors.graceMinutes = t('wizard.steps.firstShift.validation.graceMinutesInvalid');
    }

    const autoCheckout = parseInt(autoCheckoutMinutes, 10);
    if (isNaN(autoCheckout) || autoCheckout <= 0) {
      newErrors.autoCheckoutMinutes = t('wizard.steps.firstShift.validation.autoCheckoutInvalid');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [name, startTime, endTime, graceMinutes, autoCheckoutMinutes, t]);

  const handleContinue = useCallback(() => {
    if (validate()) {
      onComplete({
        name: name.trim(),
        shiftStartTime: formatTime(startTime),
        shiftEndTime: formatTime(endTime),
        graceMinutes: parseInt(graceMinutes, 10),
        autoCheckoutAfterMinutes: parseInt(autoCheckoutMinutes, 10),
      });
    }
  }, [validate, onComplete, name, startTime, endTime, graceMinutes, autoCheckoutMinutes]);

  const handleStartTimeChange = useCallback(
    (event: unknown, selectedDate?: Date) => {
      setShowStartPicker(Platform.OS === 'ios');
      if (selectedDate) {
        setStartTime(selectedDate);
        if (errors.startTime) setErrors((prev) => ({ ...prev, startTime: '' }));
      }
    },
    [errors.startTime],
  );

  const handleEndTimeChange = useCallback(
    (event: unknown, selectedDate?: Date) => {
      setShowEndPicker(Platform.OS === 'ios');
      if (selectedDate) {
        setEndTime(selectedDate);
        if (errors.endTime) setErrors((prev) => ({ ...prev, endTime: '' }));
      }
    },
    [errors.endTime],
  );

  const isValid =
    name.trim().length >= 2 &&
    endTime > startTime &&
    parseInt(graceMinutes, 10) >= 0 &&
    parseInt(autoCheckoutMinutes, 10) > 0;

  return (
    <OpsScreen scrollable>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('wizard.steps.firstShift.title')}</Text>
          <Text style={styles.subtitle}>{t('wizard.steps.firstShift.subtitle')}</Text>
        </View>

        <OpsPanel title="">
          <View style={styles.formContent}>
            <OpsInput
              label={t('wizard.steps.firstShift.shiftName')}
              placeholder={t('wizard.steps.firstShift.shiftNamePlaceholder')}
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
              }}
              errorText={errors.name}
              autoCapitalize="words"
              required
            />

            <View style={styles.timeRow}>
              <View style={styles.timeField}>
                <Text style={styles.timeLabel}>{t('wizard.steps.firstShift.startTime')}</Text>
                <OpsButton
                  label={formatTime(startTime)}
                  variant={errors.startTime ? 'destructive' : 'secondary'}
                  onPress={() => setShowStartPicker(true)}
                />
                {errors.startTime && <Text style={styles.errorText}>{errors.startTime}</Text>}
              </View>

              <View style={styles.timeField}>
                <Text style={styles.timeLabel}>{t('wizard.steps.firstShift.endTime')}</Text>
                <OpsButton
                  label={formatTime(endTime)}
                  variant={errors.endTime ? 'destructive' : 'secondary'}
                  onPress={() => setShowEndPicker(true)}
                />
                {errors.endTime && <Text style={styles.errorText}>{errors.endTime}</Text>}
              </View>
            </View>

            {(showStartPicker || showEndPicker) && (
              <DateTimePicker
                value={showStartPicker ? startTime : endTime}
                mode="time"
                is24Hour={true}
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={showStartPicker ? handleStartTimeChange : handleEndTimeChange}
              />
            )}

            <View style={styles.numericRow}>
              <View style={styles.numericField}>
                <OpsInput
                  label={t('wizard.steps.firstShift.graceMinutes')}
                  placeholder="15"
                  value={graceMinutes}
                  onChangeText={(text) => {
                    setGraceMinutes(text.replace(/[^0-9]/g, ''));
                    if (errors.graceMinutes) setErrors((prev) => ({ ...prev, graceMinutes: '' }));
                  }}
                  errorText={errors.graceMinutes}
                  keyboardType="numeric"
                  helperText={t('wizard.steps.firstShift.graceMinutesHelp')}
                />
              </View>

              <View style={styles.numericField}>
                <OpsInput
                  label={t('wizard.steps.firstShift.autoCheckoutMinutes')}
                  placeholder="600"
                  value={autoCheckoutMinutes}
                  onChangeText={(text) => {
                    setAutoCheckoutMinutes(text.replace(/[^0-9]/g, ''));
                    if (errors.autoCheckoutMinutes)
                      setErrors((prev) => ({ ...prev, autoCheckoutMinutes: '' }));
                  }}
                  errorText={errors.autoCheckoutMinutes}
                  keyboardType="numeric"
                  helperText={t('wizard.steps.firstShift.autoCheckoutHelp')}
                />
              </View>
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
  timeRow: {
    flexDirection: 'row',
    gap: 16,
  },
  timeField: {
    flex: 1,
  },
  timeLabel: {
    fontSize: 12,
    color: '#1A1A1A',
    marginBottom: 4,
    fontWeight: '500',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
  },
  numericRow: {
    flexDirection: 'row',
    gap: 16,
  },
  numericField: {
    flex: 1,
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
