import { httpsCallable } from 'firebase/functions';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { getFirebaseFunctions, getFirebaseFirestore } from './auth-service';
import { useAuthStore } from '../stores/auth-store';
import type {
  CompanyInfoData,
  BranchData,
  WifiNodeData,
  PolicyData,
  ShiftData,
  HolidayData,
} from '../stores/onboarding-store';
import type { AttendancePolicyDoc } from '@attendance/contracts';

export interface WizardCompletionResult {
  success: boolean;
  tenantId?: string;
  branchId?: string;
  wifiNodeId?: string;
  shiftId?: string;
  holidayId?: string;
  policyId?: string;
  error?: string;
}

const getTenantId = (): string => {
  const user = useAuthStore.getState().user;
  if (!user?.tenantId) throw new Error('User not authenticated');
  return user.tenantId;
};

const getUserUid = (): string => {
  const user = useAuthStore.getState().user;
  if (!user?.uid) throw new Error('User not authenticated');
  return user.uid;
};

export async function createBranchFromWizard(
  branchData: BranchData,
  tenantId: string,
  userId: string,
): Promise<{ success: boolean; branchId?: string; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const createBranchFn = httpsCallable(functions, 'createBranch');
    const result = await createBranchFn({
      tenantId,
      createdBy: userId,
      name: branchData.name,
      address: branchData.address,
      location:
        branchData.latitude && branchData.longitude
          ? { lat: branchData.latitude, lng: branchData.longitude }
          : null,
      geofenceRadiusMeters: branchData.geofenceRadiusMeters,
      timezone: branchData.timezone,
      status: 'active',
    });

    const data = (
      result as unknown as { data: { success: boolean; branchId?: string; error?: string } }
    ).data;
    return data;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create branch',
    };
  }
}

export async function createWifiNodeFromWizard(
  wifiData: WifiNodeData,
  branchId: string,
  tenantId: string,
  userId: string,
): Promise<{ success: boolean; nodeId?: string; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const createWifiNodeFn = httpsCallable(functions, 'createWifiNode');
    const result = await createWifiNodeFn({
      tenantId,
      createdBy: userId,
      branchId,
      bssid: wifiData.bssid,
      label: wifiData.label,
      status: 'active',
    });

    const data = (
      result as unknown as { data: { success: boolean; nodeId?: string; error?: string } }
    ).data;
    return data;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create Wi-Fi node',
    };
  }
}

export async function createShiftFromWizard(
  shiftData: ShiftData,
  branchId: string,
  tenantId: string,
  userId: string,
): Promise<{ success: boolean; shiftId?: string; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const createShiftFn = httpsCallable(functions, 'createShift');
    const result = await createShiftFn({
      tenantId,
      createdBy: userId,
      branchId,
      employeeId: null,
      shiftStartAt: shiftData.shiftStartTime,
      shiftEndAt: shiftData.shiftEndTime,
      graceMinutes: shiftData.graceMinutes,
      autoCheckoutAfterMinutes: shiftData.autoCheckoutAfterMinutes,
      source: 'template',
    });

    const data = (
      result as unknown as { data: { success: boolean; shiftId?: string; error?: string } }
    ).data;
    return data;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create shift',
    };
  }
}

export async function createHolidayFromWizard(
  holidayData: HolidayData,
  tenantId: string,
  userId: string,
): Promise<{ success: boolean; holidayId?: string; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const createHolidayFn = httpsCallable(functions, 'createHoliday');
    const result = await createHolidayFn({
      tenantId,
      createdBy: userId,
      date: holidayData.date,
      name: holidayData.name,
      status: 'active',
    });

    const data = (
      result as unknown as { data: { success: boolean; holidayId?: string; error?: string } }
    ).data;
    return data;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create holiday',
    };
  }
}

export async function createPolicyFromWizard(
  policyData: PolicyData,
  tenantId: string,
  userId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const db = getFirebaseFirestore();
    const policyRef = doc(db, 'tenants', tenantId, 'policies', 'default');

    const policy: AttendancePolicyDoc = {
      graceMinutesDefault: policyData.graceMinutesDefault,
      duplicateWindowMinutes: policyData.duplicateWindowMinutes,
      offlineMaxAgeHours: policyData.offlineMaxAgeHours,
      autoCheckoutAfterMinutes: policyData.autoCheckoutAfterMinutes,
      overtimeRoundingMode: 'exact_minutes',
      invalidSequenceHandling: 'reject_immediately',
      mobileVerification: policyData.mobileVerification,
      webVerification: policyData.webVerification,
      updatedAt: new Date().toISOString(),
      updatedBy: userId,
    };

    await setDoc(policyRef, policy);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create policy',
    };
  }
}

export async function markOnboardingComplete(
  tenantId: string,
  ownerUid: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const db = getFirebaseFirestore();
    const tenantRef = doc(db, 'tenants', tenantId);
    const tenantDoc = await getDoc(tenantRef);

    if (tenantDoc.exists()) {
      await setDoc(
        tenantRef,
        {
          onboardingCompleted: true,
          onboardingCompletedAt: new Date().toISOString(),
          onboardingCompletedBy: ownerUid,
        },
        { merge: true },
      );
    }

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to mark onboarding complete',
    };
  }
}

export async function executeWizardCompletion(
  companyInfo: CompanyInfoData,
  branchData: BranchData | null,
  wifiData: WifiNodeData | null,
  policyData: PolicyData | null,
  shiftData: ShiftData | null,
  holidayData: HolidayData | null,
  tenantId: string,
  userId: string,
): Promise<WizardCompletionResult> {
  const result: WizardCompletionResult = {
    success: false,
    tenantId,
  };

  try {
    let branchId: string | undefined;
    if (branchData) {
      const branchResult = await createBranchFromWizard(branchData, tenantId, userId);
      if (!branchResult.success) {
        return { ...result, error: `Branch creation failed: ${branchResult.error}` };
      }
      branchId = branchResult.branchId;
      result.branchId = branchId;
    }

    let wifiNodeId: string | undefined;
    if (wifiData && branchId) {
      const wifiResult = await createWifiNodeFromWizard(wifiData, branchId, tenantId, userId);
      if (!wifiResult.success) {
        return { ...result, error: `Wi-Fi node creation failed: ${wifiResult.error}` };
      }
      wifiNodeId = wifiResult.nodeId;
      result.wifiNodeId = wifiNodeId;
    }

    if (policyData) {
      const policyResult = await createPolicyFromWizard(policyData, tenantId, userId);
      if (!policyResult.success) {
        return { ...result, error: `Policy creation failed: ${policyResult.error}` };
      }
    }

    let shiftId: string | undefined;
    if (shiftData && branchId) {
      const shiftResult = await createShiftFromWizard(shiftData, branchId, tenantId, userId);
      if (!shiftResult.success) {
        return { ...result, error: `Shift creation failed: ${shiftResult.error}` };
      }
      shiftId = shiftResult.shiftId;
      result.shiftId = shiftId;
    }

    let holidayId: string | undefined;
    if (holidayData) {
      const holidayResult = await createHolidayFromWizard(holidayData, tenantId, userId);
      if (!holidayResult.success) {
        return { ...result, error: `Holiday creation failed: ${holidayResult.error}` };
      }
      holidayId = holidayResult.holidayId;
      result.holidayId = holidayId;
    }

    const completeResult = await markOnboardingComplete(tenantId, userId);
    if (!completeResult.success) {
      return { ...result, error: `Failed to mark onboarding complete: ${completeResult.error}` };
    }

    result.success = true;
    return result;
  } catch (error) {
    return {
      ...result,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error during wizard completion',
    };
  }
}

export function checkOnboardingRequired(): boolean {
  const user = useAuthStore.getState().user;
  if (!user || user.role !== 'Owner') return false;
  return true;
}

export function shouldShowWizard(): boolean {
  const user = useAuthStore.getState().user;
  return user?.role === 'Owner';
}
