import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsPanel, OpsButton, OpsCard } from '@attendance/ui';
import { useOnboardingStore } from '../../../../stores/onboarding-store';

export function StepReady() {
  const { t } = useTranslation();
  const router = useRouter();
  const { companyInfo, branchData, wifiNodeData, policyData, shiftData, holidayData } =
    useOnboardingStore();

  const handleGoToDashboard = () => {
    router.replace('/(owner)/overview');
  };

  const summaryItems = [
    companyInfo && {
      key: 'company',
      text: t('wizard.steps.ready.summaryItems.company', { name: companyInfo.companyName }),
      icon: '🏢',
    },
    branchData && {
      key: 'branch',
      text: t('wizard.steps.ready.summaryItems.branch', { name: branchData.name }),
      icon: '📍',
    },
    wifiNodeData && {
      key: 'wifi',
      text: t('wizard.steps.ready.summaryItems.wifi', { label: wifiNodeData.label }),
      icon: '📶',
    },
    policyData && {
      key: 'policy',
      text: t('wizard.steps.ready.summaryItems.policy'),
      icon: '⚙️',
    },
    shiftData && {
      key: 'shift',
      text: t('wizard.steps.ready.summaryItems.shift', { name: shiftData.name }),
      icon: '🕐',
    },
    holidayData && {
      key: 'holiday',
      text: t('wizard.steps.ready.summaryItems.holiday', {
        name: holidayData.name,
        date: holidayData.date,
      }),
      icon: '🎉',
    },
  ].filter(Boolean) as { key: string; text: string; icon: string }[];

  const nextStepsItems = [
    { key: 'addEmployees', text: t('wizard.steps.ready.nextStepsItems.addEmployees'), icon: '👥' },
    { key: 'assignShifts', text: t('wizard.steps.ready.nextStepsItems.assignShifts'), icon: '📋' },
    {
      key: 'inviteManagers',
      text: t('wizard.steps.ready.nextStepsItems.inviteManagers'),
      icon: '📧',
    },
  ];

  return (
    <OpsScreen scrollable>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.successHeader}>
          <Text style={styles.successIcon}>🎉</Text>
          <Text style={styles.title}>{t('wizard.steps.ready.title')}</Text>
          <Text style={styles.subtitle}>{t('wizard.steps.ready.subtitle')}</Text>
        </View>

        <OpsPanel title={t('wizard.steps.ready.summary')}>
          <View style={styles.summaryList}>
            {summaryItems.map((item) => (
              <View key={item.key} style={styles.summaryItem}>
                <Text style={styles.summaryIcon}>{item.icon}</Text>
                <Text style={styles.summaryText}>{item.text}</Text>
                <Text style={styles.checkmark}>✓</Text>
              </View>
            ))}
          </View>
        </OpsPanel>

        <OpsCard style={styles.nextStepsCard}>
          <Text style={styles.nextStepsTitle}>{t('wizard.steps.ready.nextSteps')}</Text>
          <View style={styles.nextStepsList}>
            {nextStepsItems.map((item) => (
              <View key={item.key} style={styles.nextStepItem}>
                <Text style={styles.nextStepIcon}>{item.icon}</Text>
                <Text style={styles.nextStepText}>{item.text}</Text>
              </View>
            ))}
          </View>
        </OpsCard>

        <View style={styles.actions}>
          <OpsButton
            label={t('wizard.steps.ready.goToDashboard')}
            variant="primary"
            onPress={handleGoToDashboard}
            size="lg"
            style={styles.dashboardButton}
          />
        </View>

        <Text style={styles.completedText}>{t('wizard.steps.ready.wizardCompleted')}</Text>
      </ScrollView>
    </OpsScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: 24,
  },
  successHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  successIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
  },
  summaryList: {
    gap: 12,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  summaryIcon: {
    fontSize: 20,
    marginEnd: 12,
  },
  summaryText: {
    fontSize: 14,
    color: '#1A1A1A',
    flex: 1,
  },
  checkmark: {
    fontSize: 18,
    color: '#22C55E',
    fontWeight: 'bold',
  },
  nextStepsCard: {
    marginTop: 24,
    padding: 20,
    backgroundColor: '#F0FDFA',
    borderColor: '#06B6D4',
  },
  nextStepsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  nextStepsList: {
    gap: 12,
  },
  nextStepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nextStepIcon: {
    fontSize: 20,
  },
  nextStepText: {
    fontSize: 14,
    color: '#1A1A1A',
    flex: 1,
  },
  actions: {
    marginTop: 32,
    marginBottom: 16,
  },
  dashboardButton: {
    width: '100%',
  },
  completedText: {
    fontSize: 12,
    color: '#22C55E',
    textAlign: 'center',
    fontWeight: '500',
  },
});
