import { collection, query, where, orderBy, getDocs, doc, getDoc } from 'firebase/firestore';
import { getFirebaseFirestore } from './auth-service';
import { httpsCallable } from 'firebase/functions';
import { getFirebaseFunctions } from './auth-service';
import { useAuthStore } from '../stores/auth-store';
import type { RequestDoc, RequestTimelineEntryDoc } from '@attendance/contracts';
import type {
  RequestReviewData,
  FilterState,
  PaginationState,
  SortState,
} from '../types/admin-types';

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

const getUserRole = (): string => {
  const user = useAuthStore.getState().user;
  return user?.role || 'Employee';
};

export async function fetchPendingRequests(
  filters: FilterState,
  pagination: PaginationState,
  sort: SortState,
): Promise<{ requests: RequestReviewData[]; total: number }> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();
  const role = getUserRole();

  let statusFilter: string[];
  if (role === 'Owner') {
    statusFilter = [
      'pending_manager_or_hr',
      'pending_owner_review',
      'approved',
      'rejected',
      'owner_overridden',
    ];
  } else {
    statusFilter = ['pending_manager_or_hr'];
  }

  let q = query(
    collection(db, 'tenants', tenantId, 'requests'),
    where('status', 'in', statusFilter),
    orderBy('createdAt', 'desc'),
  );

  const snapshot = await getDocs(q);
  let requests: RequestReviewData[] = [];

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data() as RequestDoc;

    let employeeName = 'Unknown';
    try {
      const empDoc = await getDoc(doc(db, 'tenants', tenantId, 'employees', data.employeeId));
      if (empDoc.exists()) {
        employeeName = empDoc.data().fullName;
      }
    } catch {
      // Employee might not exist
    }

    const timeline: RequestTimelineEntryDoc[] = [];
    try {
      const timelineSnapshot = await getDocs(
        collection(db, 'tenants', tenantId, 'requests', docSnap.id, 'timeline'),
      );
      timelineSnapshot.docs.forEach((td) => {
        timeline.push(td.data() as RequestTimelineEntryDoc);
      });
    } catch {
      // Timeline might not exist
    }

    requests.push({
      requestId: docSnap.id,
      requestType: data.requestType,
      employeeId: data.employeeId,
      employeeName,
      reason: data.reason,
      status: data.status,
      currentApproverRole: data.currentApproverRole,
      requestedDevice: data.requestedDevice || undefined,
      requestedAdjustment: data.requestedAdjustment || undefined,
      targetSessionId: data.targetSessionId || undefined,
      createdAt: data.createdAt,
      timeline,
    });
  }

  // Client-side filtering
  if (filters.requestType) {
    requests = requests.filter((r) => r.requestType === filters.requestType);
  }

  if (filters.status) {
    requests = requests.filter((r) => r.status === filters.status);
  }

  const total = requests.length;
  const start = (pagination.page - 1) * pagination.pageSize;
  requests = requests.slice(start, start + pagination.pageSize);

  return { requests, total };
}

export async function fetchPendingRequestsCount(): Promise<number> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();
  const role = getUserRole();

  let statusFilter: string[];
  if (role === 'Owner') {
    statusFilter = ['pending_manager_or_hr', 'pending_owner_review'];
  } else {
    statusFilter = ['pending_manager_or_hr'];
  }

  const q = query(
    collection(db, 'tenants', tenantId, 'requests'),
    where('status', 'in', statusFilter),
  );

  const snapshot = await getDocs(q);
  return snapshot.size;
}

export async function approveRequest(
  requestId: string,
  note?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const approveFn = httpsCallable(functions, 'approveRequest');
    const result = await approveFn({
      requestId,
      tenantId: getTenantId(),
      approvedBy: getUserUid(),
      approverRole: getUserRole(),
      note: note || 'Approved',
    });

    const resultData = (result as unknown as { data: { success: boolean; error?: string } }).data;
    return resultData;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to approve request',
    };
  }
}

export async function rejectRequest(
  requestId: string,
  reason: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const rejectFn = httpsCallable(functions, 'rejectRequest');
    const result = await rejectFn({
      requestId,
      tenantId: getTenantId(),
      rejectedBy: getUserUid(),
      rejecterRole: getUserRole(),
      reason,
    });

    const resultData = (result as unknown as { data: { success: boolean; error?: string } }).data;
    return resultData;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to reject request',
    };
  }
}

export async function ownerOverrideRequest(
  requestId: string,
  overrideReason: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const overrideFn = httpsCallable(functions, 'ownerOverrideRequest');
    const result = await overrideFn({
      requestId,
      tenantId: getTenantId(),
      overriddenBy: getUserUid(),
      overrideReason,
    });

    const resultData = (result as unknown as { data: { success: boolean; error?: string } }).data;
    return resultData;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to override request',
    };
  }
}
