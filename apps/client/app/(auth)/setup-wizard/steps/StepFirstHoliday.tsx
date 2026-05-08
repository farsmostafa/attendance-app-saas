import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsPanel, OpsInput, OpsButton, OpsNotice } from '@attendance/ui';
import type { HolidayData } from '../../../../stores/onboarding-store';

interface StepFirstHolidayProps {
  initialData?: HolidayData | null;
  onComplete: (data: HolidayData | null) => void;
  onBack: () => void;
}

export function StepFirstHoliday({ initialData, onComplete, onBack }: StepFirstHolidayProps) {
  const { t } = useTranslation();
  const [date, setDate] = useState(() => {
    if (initialData?.date) {
      return new Date(initialData.date);
    }
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    nextYear.setMonth(0, 1);
    return nextYear;
  });
  const [holidayName, setHolidayName] = useState(initialData?.name ?? '');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [addHoliday, setAddHoliday] = useState(!!initialData);

  const formatDate = (d: Date): string => {
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatDisplayDate = (d: Date): string => {
    return d.toLocaleDateString('en-GB', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const validate = useCallback((): boolean => {
    if (!addHoliday) return true;

    const newErrors: Record<string, string> = {};

    if (!holidayName.trim()) {
      newErrors.holidayName = t('wizard.steps.firstHoliday.validation.nameRequired');
    } else if (holidayName.trim().length < 2) {
      newErrors.holidayName = t('wizard.steps.firstHoliday.validation.nameMin');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [holidayName, addHoliday, t]);

  const handleContinue = useCallback(() => {
    if (validate()) {
      if (addHoliday) {
        onComplete({
          date: formatDate(date),
          name: holidayName.trim(),
        });
      } else {
        onComplete(null);
      }
    }
  }, [validate, onComplete, addHoliday, date, holidayName]);

  const handleDateChange = useCallback((event: unknown, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setDate(selectedDate);
    }
  }, []);

  const handleSkip = useCallback(() => {
    onComplete(null);
  }, [onComplete]);

  return (
    <OpsScreen scrollable>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('wizard.steps.firstHoliday.title')}</Text>
          <Text style={styles.subtitle}>{t('wizard.steps.firstHoliday.subtitle')}</Text>
        </View>

        <OpsPanel title="">
          <View style={styles.formContent}>
            <Text style={styles.optionalLabel}>{t('wizard.optional')}</Text>

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>{t('wizard.steps.firstHoliday.addHoliday')}</Text>
              <OpsButton
                label={addHoliday ? t('common.confirm') : t('wizard.skip')}
                variant={addHoliday ? 'secondary' : 'ghost'}
                onPress={() => setAddHoliday(!addHoliday)}
                size="sm"
              />
            </View>

            {addHoliday && (
              <>
                <View style={styles.dateSection}>
                  <Text style={styles.dateLabel}>{t('wizard.steps.firstHoliday.holidayDate')}</Text>
                  <OpsButton
                    label={formatDisplayDate(date)}
                    variant="secondary"
                    onPress={() => setShowDatePicker(true)}
                  />
                </View>

                {showDatePicker && (
                  <DateTimePicker
                    value={date}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={handleDateChange}
                    minimumDate={new Date()}
                  />
                )}

                <OpsInput
                  label={t('wizard.steps.firstHoliday.holidayName')}
                  placeholder={t('wizard.steps.firstHoliday.holidayNamePlaceholder')}
                  value={holidayName}
                  onChangeText={(text) => {
                    setHolidayName(text);
                    if (errors.holidayName) setErrors((prev) => ({ ...prev, holidayName: '' }));
                  }}
                  errorText={errors.holidayName}
                  autoCapitalize="words"
                  required
                />

                <OpsNotice
                  type="info"
                  message="Employees will not be able to check in on this day."
                  style={styles.notice}
                />
              </>
            )}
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
            label={addHoliday ? t('wizard.next') : t('wizard.skip')}
            variant="primary"
            onPress={handleContinue}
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
  optionalLabel: {
    fontSize: 12,
    color: '#06B6D4',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: -8,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleLabel: {
    fontSize: 14,
    color: '#1A1A1A',
    fontWeight: '500',
  },
  dateSection: {
    marginVertical: 8,
  },
  dateLabel: {
    fontSize: 12,
    color: '#1A1A1A',
    marginBottom: 4,
    fontWeight: '500',
  },
  notice: {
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
