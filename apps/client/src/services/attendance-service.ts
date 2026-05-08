import { getFirebaseFunctions, getFirebaseFirestore } from './auth-service';
import { httpsCallable } from 'firebase/functions';
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  addDoc,
  updateDoc,
  doc,
} from 'firebase/firestore';
import type {
  AttendanceEventDoc,
  AttendanceSessionDoc,
  SubmitAttendancePayload,
  QueuedAttendanceEventLocal,
  AssignedShiftDoc,
} from '@attendance/contracts';
import { useOfflineQueueStore } from '../stores/offline-queue-store';
import { useAttendanceCaptureStore } from '../stores/attendance-capture-store';
import { getQueueStorage } from './offline-queue-storage';
import { collectEvidence } from './evidence-collection';
import { generateIdempotencyKey } from '@attendance/domain';
import { Platform } from 'react-native';

export interface SubmitAttendanceResult {
  success: boolean;
  sessionId?: string;
  error?: string;
  isOffline: boolean;
}

export async function submitAttendance(
  eventType: 'CHECK_IN' | 'CHECK_OUT',
): Promise<SubmitAttendanceResult> {
  const captureStore = useAttendanceCaptureStore.getState();
  const queueStore = useOfflineQueueStore.getState();

  const shift = captureStore.currentShift;
  if (!shift) {
    return { success: false, error: 'No active shift found', isOffline: false };
  }

  const authStore = await import('../stores/auth-store').then((m) => m.useAuthStore.getState());
  const user = authStore.user;
  if (!user || !user.tenantId || !user.employeeId) {
    return { success: false, error: 'User not authenticated', isOffline: false };
  }

  // Collect evidence
  const evidence = await collectEvidence();

  const timestamp = evidence.timestamp;
  const idempotencyKey = generateIdempotencyKey(
    user.employeeId,
    eventType,
    timestamp,
    evidence.location.location ? 'geo' : 'no-geo',
  );

  const payload: SubmitAttendancePayload = {
    eventType,
    employeeId: user.employeeId,
    shiftId:
      shift.shiftEndAt < shift.shiftStartAt
        ? `${shift.employeeId}-${Date.now()}`
        : shift.employeeId,
    branchId: shift.branchId,
    deviceId: Platform.OS === 'web' ? 'web-device' : `${Platform.OS}-device`,
    platform: evidence.platform,
    clientTimestamp: timestamp,
    idempotencyKey,
    location: evidence.location.location || undefined,
    bssid: evidence.wifi?.bssid || undefined,
    isOffline: false,
  };

  // Try online submission first
  try {
    const functions = getFirebaseFunctions();
    const submitFn = httpsCallable(functions, 'submitAttendanceEvent');
    const result = await submitFn(payload);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = (result as any).data || result;

    if (data.success) {
      // Update capture store with new session state
      if (data.session) {
        captureStore.setCurrentSession(data.session);
      }
      return { success: true, sessionId: data.sessionId, isOffline: false };
    }

    return { success: false, error: data.error || 'Submission failed', isOffline: false };
  } catch (error) {
    // Network error - queue for offline
    const offlineEvent: QueuedAttendanceEventLocal = {
      localId: `local-${Date.now()}`,
      eventType: payload.eventType,
      employeeId: payload.employeeId,
      shiftId: payload.shiftId,
      branchId: payload.branchId,
      deviceId: payload.deviceId,
      platform: payload.platform,
      clientTimestamp: payload.clientTimestamp,
      idempotencyKey: payload.idempotencyKey,
      location: payload.location,
      bssid: payload.bssid,
      queueState: 'CapturedLocal',
      retryCount: 0,
      lastRetryAt: null,
      errorMessage: null,
      createdAt: timestamp,
    };

    // Save to offline storage
    const storage = getQueueStorage(evidence.platform);
    await storage.addEvent(offlineEvent);

    // Update queue store
    queueStore.addToQueue(offlineEvent);

    return { success: true, isOffline: true };
  }
}

export async function syncOfflineQueue(): Promise<{ synced: number; failed: number }> {
  const queueStore = useOfflineQueueStore.getState();
  const queue = queueStore.queue.filter(
    (e) => e.queueState === 'CapturedLocal' || e.queueState === 'PendingVerification',
  );

  let synced = 0;
  let failed = 0;

  const storage = getQueueStorage(Platform.OS === 'web' ? 'web' : 'mobile');

  for (const event of queue) {
    try {
      queueStore.updateQueueItem(event.localId, {
        queueState: 'PendingVerification',
        lastRetryAt: new Date().toISOString(),
      });

      const payload: SubmitAttendancePayload = {
        eventType: event.eventType,
        employeeId: event.employeeId,
        shiftId: event.shiftId,
        branchId: event.branchId,
        deviceId: event.deviceId,
        platform: event.platform,
        clientTimestamp: event.clientTimestamp,
        idempotencyKey: event.idempotencyKey,
        location: event.location,
        bssid: event.bssid,
        isOffline: true,
      };

      const functions = getFirebaseFunctions();
      const submitFn = httpsCallable(functions, 'submitAttendanceEvent');
      const result = await submitFn(payload);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = (result as any).data || result;

      if (data.success) {
        queueStore.updateQueueItem(event.localId, { queueState: 'Synced' });
        await storage.updateEvent(event.localId, { queueState: 'Synced' });
        synced++;
      } else {
        queueStore.updateQueueItem(event.localId, {
          queueState: 'Rejected',
          errorMessage: data.error || 'Sync failed',
        });
        await storage.updateEvent(event.localId, { queueState: 'Rejected' });
        failed++;
      }
    } catch (error) {
      const newRetryCount = event.retryCount + 1;
      queueStore.updateQueueItem(event.localId, {
        retryCount: newRetryCount,
        errorMessage: error instanceof Error ? error.message : 'Sync failed',
      });
      await storage.updateEvent(event.localId, {
        retryCount: newRetryCount,
        errorMessage: error instanceof Error ? error.message : 'Sync failed',
      });
      failed++;
    }
  }

  queueStore.setLastSyncAt(new Date().toISOString());
  return { synced, failed };
}

export async function fetchTodaysShift(employeeId: string): Promise<AssignedShiftDoc | null> {
  try {
    const db = getFirebaseFirestore();
    const today = new Date().toISOString().split('T')[0];

    const q = query(
      collection(db, 'assignedShifts'),
      where('employeeId', '==', employeeId),
      where('status', '==', 'scheduled'),
      orderBy('shiftStartAt', 'asc'),
      limit(1),
    );

    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;

    return snapshot.docs[0].data() as AssignedShiftDoc;
  } catch (error) {
    console.error("Failed to fetch today's shift:", error);
    return null;
  }
}

export async function fetchAttendanceSession(
  sessionId: string,
): Promise<AttendanceSessionDoc | null> {
  try {
    const db = getFirebaseFirestore();
    const docRef = doc(db, 'attendanceSessions', sessionId);
    const snapshot = await getDocs(collection(db, 'attendanceSessions'));

    const found = snapshot.docs.find((d) => d.id === sessionId);
    if (!found) return null;

    return found.data() as AttendanceSessionDoc;
  } catch (error) {
    console.error('Failed to fetch session:', error);
    return null;
  }
}
