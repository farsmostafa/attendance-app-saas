import { getFirebaseFunctions } from './auth-service';
import { httpsCallable } from 'firebase/functions';
import type { CreateRequestPayload, RequestDoc } from '@attendance/contracts';

export async function submitDeviceChangeRequest(
  employeeId: string,
  newDeviceId: string,
  reason: string,
): Promise<{ success: boolean; requestId?: string; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const submitFn = httpsCallable(functions, 'submitRequest');
    const payload: CreateRequestPayload = {
      requestType: 'DEVICE_CHANGE',
      employeeId,
      reason,
      requestedDevice: { newDeviceId },
      attachments: [],
    };

    const result = await submitFn(payload);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = (result as any).data || result;

    if (data.success) {
      return { success: true, requestId: data.requestId };
    }

    return { success: false, error: data.error || 'Failed to submit request' };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to submit request',
    };
  }
}

export async function submitAttendanceAdjustmentRequest(
  employeeId: string,
  targetSessionId: string,
  requestedCheckInAt: string | null,
  requestedCheckOutAt: string | null,
  reason: string,
): Promise<{ success: boolean; requestId?: string; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const submitFn = httpsCallable(functions, 'submitRequest');
    const payload: CreateRequestPayload = {
      requestType: 'ATTENDANCE_ADJUSTMENT',
      employeeId,
      reason,
      targetSessionId,
      requestedAdjustment: {
        requestedCheckInAt,
        requestedCheckOutAt,
      },
      attachments: [],
    };

    const result = await submitFn(payload);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = (result as any).data || result;

    if (data.success) {
      return { success: true, requestId: data.requestId };
    }

    return { success: false, error: data.error || 'Failed to submit request' };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to submit request',
    };
  }
}

export async function fetchMyRequests(employeeId: string): Promise<RequestDoc[]> {
  try {
    const functions = getFirebaseFunctions();
    const fetchFn = httpsCallable(functions, 'getMyRequests');
    const result = await fetchFn({ employeeId });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = (result as any).data || result;
    return data.requests || [];
  } catch (error) {
    console.error('Failed to fetch requests:', error);
    return [];
  }
}
