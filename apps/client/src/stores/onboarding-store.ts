import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type WizardStep =
  | 'company-info'
  | 'first-branch'
  | 'first-wifi'
  | 'attendance-policy'
  | 'first-shift'
  | 'first-holiday'
  | 'ready';

export interface CompanyInfoData {
  companyName: string;
  slug: string;
  defaultLocale: 'en' | 'ar';
}

export interface BranchData {
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  geofenceRadiusMeters: number;
  timezone: string;
}

export interface WifiNodeData {
  bssid: string;
  label: string;
}

export interface PolicyData {
  graceMinutesDefault: number;
  autoCheckoutAfterMinutes: number;
  duplicateWindowMinutes: number;
  offlineMaxAgeHours: number;
  mobileVerification: {
    requireDevice: boolean;
    requireBssid: boolean;
    requireLocation: boolean;
  };
  webVerification: {
    requireDevice: boolean;
    requireLocation: boolean;
    requireAppCheck: boolean;
  };
}

export interface ShiftData {
  name: string;
  shiftStartTime: string;
  shiftEndTime: string;
  graceMinutes: number;
  autoCheckoutAfterMinutes: number;
}

export interface HolidayData {
  date: string;
  name: string;
}

export interface OnboardingState {
  currentStep: WizardStep;
  completedSteps: WizardStep[];
  isCompleted: boolean;
  isSkipped: boolean;
  companyInfo: CompanyInfoData | null;
  branchData: BranchData | null;
  wifiNodeData: WifiNodeData | null;
  policyData: PolicyData | null;
  shiftData: ShiftData | null;
  holidayData: HolidayData | null;
  tenantId: string | null;

  setCurrentStep: (step: WizardStep) => void;
  goToNextStep: () => void;
  goToPreviousStep: () => void;
  completeStep: (step: WizardStep, data: Partial<OnboardingState>) => void;
  markWizardComplete: (tenantId: string) => void;
  skipWizard: () => void;
  resetWizard: () => void;
}

const STEP_ORDER: WizardStep[] = [
  'company-info',
  'first-branch',
  'first-wifi',
  'attendance-policy',
  'first-shift',
  'first-holiday',
  'ready',
];

const STEP_DATA_KEYS: Record<
  WizardStep,
  keyof Omit<
    OnboardingState,
    'currentStep' | 'completedSteps' | 'isCompleted' | 'isSkipped' | 'tenantId'
  >
> = {
  'company-info': 'companyInfo',
  'first-branch': 'branchData',
  'first-wifi': 'wifiNodeData',
  'attendance-policy': 'policyData',
  'first-shift': 'shiftData',
  'first-holiday': 'holidayData',
  ready: 'companyInfo',
};

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set, get) => ({
      currentStep: 'company-info',
      completedSteps: [],
      isCompleted: false,
      isSkipped: false,
      companyInfo: null,
      branchData: null,
      wifiNodeData: null,
      policyData: null,
      shiftData: null,
      holidayData: null,
      tenantId: null,

      setCurrentStep: (step) => set({ currentStep: step }),

      goToNextStep: () => {
        const { currentStep } = get();
        const currentIndex = STEP_ORDER.indexOf(currentStep);
        if (currentIndex < STEP_ORDER.length - 1) {
          set({ currentStep: STEP_ORDER[currentIndex + 1] });
        }
      },

      goToPreviousStep: () => {
        const { currentStep } = get();
        const currentIndex = STEP_ORDER.indexOf(currentStep);
        if (currentIndex > 0) {
          set({ currentStep: STEP_ORDER[currentIndex - 1] });
        }
      },

      completeStep: (step, data) => {
        const { completedSteps } = get();
        const updatedCompletedSteps = completedSteps.includes(step)
          ? completedSteps
          : [...completedSteps, step];

        const dataKey = STEP_DATA_KEYS[step];
        const updateData: Record<string, unknown> = {
          completedSteps: updatedCompletedSteps,
          ...data,
        };

        set(updateData as Partial<OnboardingState>);
      },

      markWizardComplete: (tenantId) => {
        set({
          isCompleted: true,
          tenantId,
          currentStep: 'ready',
        });
      },

      skipWizard: () => {
        set({ isSkipped: true, isCompleted: true });
      },

      resetWizard: () => {
        set({
          currentStep: 'company-info',
          completedSteps: [],
          isCompleted: false,
          isSkipped: false,
          companyInfo: null,
          branchData: null,
          wifiNodeData: null,
          policyData: null,
          shiftData: null,
          holidayData: null,
          tenantId: null,
        });
      },
    }),
    {
      name: 'onboarding-wizard-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        currentStep: state.currentStep,
        completedSteps: state.completedSteps,
        isCompleted: state.isCompleted,
        isSkipped: state.isSkipped,
        companyInfo: state.companyInfo,
        branchData: state.branchData,
        wifiNodeData: state.wifiNodeData,
        policyData: state.policyData,
        shiftData: state.shiftData,
        holidayData: state.holidayData,
        tenantId: state.tenantId,
      }),
    },
  ),
);

export const getStepIndex = (step: WizardStep): number => STEP_ORDER.indexOf(step);
export const getTotalSteps = (): number => STEP_ORDER.length - 1;
export const isStepCompleted = (state: OnboardingState, step: WizardStep): boolean =>
  state.completedSteps.includes(step);
export const canProceedToNext = (state: OnboardingState): boolean => {
  const currentIndex = getStepIndex(state.currentStep);
  return currentIndex < STEP_ORDER.length - 1;
};
