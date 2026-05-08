import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import { OpsScreen, OpsPanel, OpsButton, OpsNotice } from '@attendance/ui';
import {
  useOnboardingStore,
  type WizardStep,
  type CompanyInfoData,
  type BranchData,
  type WifiNodeData,
  type PolicyData,
  type ShiftData,
  type HolidayData,
  getStepIndex,
  getTotalSteps,
} from '../../src/stores/onboarding-store';
import { useAuthStore } from '../../src/stores/auth-store';
import { executeWizardCompletion } from '../../src/services/onboarding-service';
import {
  StepCompanyInfo,
  StepFirstBranch,
  StepFirstWifi,
  StepAttendancePolicy,
  StepFirstShift,
  StepFirstHoliday,
  StepReady,
} from './steps';

const STEPS: WizardStep[] = [
  'company-info',
  'first-branch',
  'first-wifi',
  'attendance-policy',
  'first-shift',
  'first-holiday',
  'ready',
];

const STEP_COMPONENTS: Record<
  WizardStep,
  React.ComponentType<{
    initialData?: unknown;
    onComplete: (data: unknown) => void;
    onBack?: () => void;
    onSkip?: () => void;
  }>
> = {
  'company-info': StepCompanyInfo as React.ComponentType<{
    initialData?: CompanyInfoData | null;
    onComplete: (data: CompanyInfoData) => void;
    onBack?: () => void;
    onSkip?: () => void;
  }>,
  'first-branch': StepFirstBranch as React.ComponentType<{
    initialData?: BranchData | null;
    onComplete: (data: BranchData) => void;
    onBack?: () => void;
    onSkip?: () => void;
  }>,
  'first-wifi': StepFirstWifi as React.ComponentType<{
    initialData?: WifiNodeData | null;
    onComplete: (data: WifiNodeData) => void;
    onBack?: () => void;
    onSkip?: () => void;
  }>,
  'attendance-policy': StepAttendancePolicy as React.ComponentType<{
    initialData?: PolicyData | null;
    onComplete: (data: PolicyData) => void;
    onBack?: () => void;
    onSkip?: () => void;
  }>,
  'first-shift': StepFirstShift as React.ComponentType<{
    initialData?: ShiftData | null;
    onComplete: (data: ShiftData) => void;
    onBack?: () => void;
    onSkip?: () => void;
  }>,
  'first-holiday': StepFirstHoliday as React.ComponentType<{
    initialData?: HolidayData | null;
    onComplete: (data: HolidayData | null) => void;
    onBack?: () => void;
    onSkip?: () => void;
  }>,
  ready: StepReady as React.ComponentType<{
    initialData?: unknown;
    onComplete?: () => void;
    onBack?: () => void;
    onSkip?: () => void;
  }>,
};

export default function SetupWizardPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  const {
    currentStep,
    completedSteps,
    isCompleted,
    isSkipped,
    companyInfo,
    branchData,
    wifiNodeData,
    policyData,
    shiftData,
    holidayData,
    setCurrentStep,
    completeStep,
    markWizardComplete,
    skipWizard,
  } = useOnboardingStore();

  const [isExecuting, setIsExecuting] = useState(false);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [showSkipConfirm, setShowSkipConfirm] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'Owner') {
      router.replace('/(auth)/sign-in');
    }
  }, [user, router]);

  useEffect(() => {
    if (currentStep === 'ready' && !isCompleted && !isExecuting) {
      handleExecuteWizard();
    }
  }, [currentStep, isCompleted]);

  const handleStepComplete = useCallback(
    (step: WizardStep, data: unknown) => {
      completeStep(step, { [step]: data });
      const stepIndex = STEPS.indexOf(step);
      if (stepIndex < STEPS.length - 1) {
        setCurrentStep(STEPS[stepIndex + 1]);
      }
    },
    [completeStep, setCurrentStep],
  );

  const handleBack = useCallback(() => {
    const stepIndex = STEPS.indexOf(currentStep);
    if (stepIndex > 0) {
      setCurrentStep(STEPS[stepIndex - 1]);
    }
  }, [currentStep, setCurrentStep]);

  const handleSkip = useCallback(() => {
    Alert.alert(t('wizard.confirmSkip.title'), t('wizard.confirmSkip.message'), [
      { text: t('wizard.confirmSkip.cancel'), style: 'cancel' },
      {
        text: t('wizard.confirmSkip.confirm'),
        onPress: () => {
          skipWizard();
          router.replace('/(owner)/overview');
        },
      },
    ]);
  }, [t, skipWizard, router]);

  const handleExecuteWizard = useCallback(async () => {
    const tenantId = user?.tenantId;
    if (!tenantId || !user?.uid || !companyInfo) {
      return;
    }

    setIsExecuting(true);
    setExecutionError(null);

    try {
      const result = await executeWizardCompletion(
        companyInfo,
        branchData,
        wifiNodeData,
        policyData,
        shiftData,
        holidayData,
        tenantId,
        user.uid,
      );

      if (result.success) {
        markWizardComplete(tenantId);
      } else {
        setExecutionError(result.error ?? t('wizard.errors.completionError'));
      }
    } catch (error) {
      setExecutionError(error instanceof Error ? error.message : t('wizard.errors.generic'));
    } finally {
      setIsExecuting(false);
    }
  }, [
    user,
    companyInfo,
    branchData,
    wifiNodeData,
    policyData,
    shiftData,
    holidayData,
    markWizardComplete,
    t,
  ]);

  const getInitialData = useCallback(() => {
    switch (currentStep) {
      case 'company-info':
        return companyInfo;
      case 'first-branch':
        return branchData;
      case 'first-wifi':
        return wifiNodeData;
      case 'attendance-policy':
        return policyData;
      case 'first-shift':
        return shiftData;
      case 'first-holiday':
        return holidayData;
      default:
        return null;
    }
  }, [currentStep, companyInfo, branchData, wifiNodeData, policyData, shiftData, holidayData]);

  const StepComponent = STEP_COMPONENTS[currentStep];
  const stepIndex = getStepIndex(currentStep);
  const totalSteps = getTotalSteps();
  const isStepCompleted = completedSteps.includes(currentStep);

  const renderProgressBar = () => {
    const progress = stepIndex / totalSteps;
    return (
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={styles.progressText}>
          {t('wizard.progress', { current: stepIndex + 1, total: totalSteps })}
        </Text>
      </View>
    );
  };

  const renderStepNavigation = () => {
    if (currentStep === 'company-info') {
      return (
        <View style={styles.stepActions}>
          <OpsButton label={t('wizard.skip')} variant="ghost" onPress={handleSkip} />
        </View>
      );
    }

    if (currentStep === 'ready') {
      return null;
    }

    return null;
  };

  if (!user || user.role !== 'Owner') {
    return (
      <OpsScreen>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#06B6D4" />
        </View>
      </OpsScreen>
    );
  }

  return (
    <OpsScreen>
      <View style={styles.container}>
        {currentStep !== 'ready' && (
          <View style={styles.header}>
            <Text style={styles.headerTitle}>{t('wizard.title')}</Text>
            <Text style={styles.headerSubtitle}>{t('wizard.subtitle')}</Text>
          </View>
        )}

        {currentStep !== 'ready' && renderProgressBar()}

        {executionError && (
          <OpsNotice type="error" message={executionError} style={styles.errorNotice} />
        )}

        {isExecuting ? (
          <View style={styles.executingContainer}>
            <ActivityIndicator size="large" color="#06B6D4" />
            <Text style={styles.executingText}>Setting up your company...</Text>
          </View>
        ) : (
          <>
            <View style={styles.stepContent}>
              <StepComponent
                initialData={getInitialData()}
                onComplete={(data) => handleStepComplete(currentStep, data)}
                onBack={handleBack}
                onSkip={currentStep === 'company-info' ? handleSkip : undefined}
              />
            </View>

            {renderStepNavigation()}
          </>
        )}
      </View>
    </OpsScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666666',
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#06B6D4',
  },
  progressText: {
    fontSize: 12,
    color: '#999999',
    marginTop: 4,
    textAlign: 'right',
  },
  errorNotice: {
    marginBottom: 16,
  },
  stepContent: {
    flex: 1,
  },
  stepActions: {
    paddingTop: 16,
  },
  executingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  executingText: {
    fontSize: 16,
    color: '#666666',
  },
});
