import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  getDoc,
  Timestamp,
} from 'firebase/firestore';
import { getFirebaseFirestore } from './auth-service';
import { httpsCallable } from 'firebase/functions';
import { getFirebaseFunctions } from './auth-service';
import type {
  EmployeeDoc,
  BranchDoc,
  WifiNodeDoc,
  AssignedShiftDoc,
  HolidayDoc,
  AttendancePolicyDoc,
  EmployeeStatus,
} from '@attendance/contracts';
import type {
  EmployeeFormData,
  BranchFormData,
  WifiNodeFormData,
  ShiftFormData,
  HolidayFormData,
  PolicyFormData,
  FilterState,
  PaginationState,
  SortState,
} from '../types/admin-types';
import { useAuthStore } from '../stores/auth-store';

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

const getScopedBranchIds = (): string[] => {
  const user = useAuthStore.getState().user;
  return user?.scope?.branchIds || [];
};

export async function fetchEmployees(
  filters: FilterState,
  pagination: PaginationState,
  sort: SortState,
): Promise<{ employees: EmployeeDoc[]; total: number }> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();
  const scopedBranchIds = getScopedBranchIds();
  const role = getUserRole();

  let q = query(
    collection(db, 'tenants', tenantId, 'employees'),
    orderBy(sort.column === 'fullName' ? 'fullName' : sort.column, sort.direction),
  );

  if (role === 'Manager' && scopedBranchIds.length > 0) {
    q = query(q, where('primaryBranchId', 'in', scopedBranchIds));
  }

  if (filters.status) {
    q = query(q, where('status', '==', filters.status));
  }

  if (filters.branchId) {
    q = query(q, where('primaryBranchId', '==', filters.branchId));
  }

  if (filters.search) {
    // Firestore doesn't support OR queries, so we filter client-side
  }

  const snapshot = await getDocs(q);
  let employees = snapshot.docs.map((d) => ({ ...d.data(), id: d.id })) as EmployeeDoc[];

  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    employees = employees.filter(
      (e) =>
        e.fullName.toLowerCase().includes(searchLower) ||
        e.employeeCode.toLowerCase().includes(searchLower),
    );
  }

  const total = employees.length;
  const start = (pagination.page - 1) * pagination.pageSize;
  employees = employees.slice(start, start + pagination.pageSize);

  return { employees, total };
}

export async function fetchEmployeeById(employeeId: string): Promise<EmployeeDoc | null> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();

  const docRef = doc(db, 'tenants', tenantId, 'employees', employeeId);
  const snapshot = await getDoc(docRef);

  if (!snapshot.exists()) return null;
  return { ...snapshot.data(), id: snapshot.id } as EmployeeDoc;
}

export async function createEmployee(
  data: EmployeeFormData,
): Promise<{ success: boolean; employeeId?: string; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const createEmployeeFn = httpsCallable(functions, 'createEmployee');
    const result = await createEmployeeFn({
      ...data,
      tenantId: getTenantId(),
    });

    const data_1 = (
      result as unknown as { data: { success: boolean; employeeId?: string; error?: string } }
    ).data;
    return data_1;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create employee',
    };
  }
}

export async function updateEmployee(
  employeeId: string,
  data: Partial<EmployeeFormData>,
): Promise<{ success: boolean; error?: string }> {
  try {
    const db = getFirebaseFirestore();
    const tenantId = getTenantId();
    const docRef = doc(db, 'tenants', tenantId, 'employees', employeeId);

    await updateDoc(docRef, {
      ...data,
      updatedAt: new Date().toISOString(),
    });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update employee',
    };
  }
}

export async function deactivateEmployee(
  employeeId: string,
): Promise<{ success: boolean; error?: string }> {
  return updateEmployee(employeeId, { status: 'terminated' });
}

export async function fetchBranches(
  filters: FilterState,
  pagination: PaginationState,
  sort: SortState,
): Promise<{ branches: (BranchDoc & { id: string })[]; total: number }> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();
  const scopedBranchIds = getScopedBranchIds();
  const role = getUserRole();

  let q = query(
    collection(db, 'tenants', tenantId, 'branches'),
    orderBy(sort.column === 'name' ? 'name' : sort.column, sort.direction),
  );

  if (role === 'Manager' && scopedBranchIds.length > 0) {
    q = query(q, where('__name__', 'in', scopedBranchIds));
  }

  if (filters.status) {
    q = query(q, where('status', '==', filters.status));
  }

  const snapshot = await getDocs(q);
  let branches = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));

  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    branches = branches.filter(
      (b) =>
        b.name.toLowerCase().includes(searchLower) || b.address.toLowerCase().includes(searchLower),
    );
  }

  const total = branches.length;
  const start = (pagination.page - 1) * pagination.pageSize;
  branches = branches.slice(start, start + pagination.pageSize);

  return { branches, total };
}

export async function fetchBranchById(branchId: string): Promise<BranchDoc | null> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();

  const docRef = doc(db, 'tenants', tenantId, 'branches', branchId);
  const snapshot = await getDoc(docRef);

  if (!snapshot.exists()) return null;
  return { ...snapshot.data(), id: snapshot.id } as BranchDoc;
}

export async function createBranch(
  data: BranchFormData,
): Promise<{ success: boolean; branchId?: string; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const createBranchFn = httpsCallable(functions, 'createBranch');
    const result = await createBranchFn({
      ...data,
      tenantId: getTenantId(),
      createdBy: getUserUid(),
    });

    const resultData = (
      result as unknown as { data: { success: boolean; branchId?: string; error?: string } }
    ).data;
    return resultData;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create branch',
    };
  }
}

export async function updateBranch(
  branchId: string,
  data: Partial<BranchFormData>,
): Promise<{ success: boolean; error?: string }> {
  try {
    const db = getFirebaseFirestore();
    const tenantId = getTenantId();
    const docRef = doc(db, 'tenants', tenantId, 'branches', branchId);

    await updateDoc(docRef, {
      ...data,
      updatedAt: new Date().toISOString(),
    });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update branch',
    };
  }
}

export async function fetchWifiNodes(
  filters: FilterState,
  pagination: PaginationState,
  sort: SortState,
): Promise<{ wifiNodes: (WifiNodeDoc & { id: string; branchId: string })[]; total: number }> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();
  const scopedBranchIds = getScopedBranchIds();
  const role = getUserRole();

  let q = query(
    collection(db, 'tenants', tenantId, 'wifiNodes'),
    orderBy(sort.column === 'label' ? 'label' : sort.column, sort.direction),
  );

  if (role === 'Manager' && scopedBranchIds.length > 0) {
    q = query(q, where('branchId', 'in', scopedBranchIds));
  }

  if (filters.status) {
    q = query(q, where('status', '==', filters.status));
  }

  if (filters.branchId) {
    q = query(q, where('branchId', '==', filters.branchId));
  }

  const snapshot = await getDocs(q);
  let wifiNodes = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));

  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    wifiNodes = wifiNodes.filter(
      (w) =>
        w.label.toLowerCase().includes(searchLower) || w.bssid.toLowerCase().includes(searchLower),
    );
  }

  const total = wifiNodes.length;
  const start = (pagination.page - 1) * pagination.pageSize;
  wifiNodes = wifiNodes.slice(start, start + pagination.pageSize);

  return { wifiNodes, total };
}

export async function createWifiNode(
  data: WifiNodeFormData,
): Promise<{ success: boolean; nodeId?: string; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const createWifiNodeFn = httpsCallable(functions, 'createWifiNode');
    const result = await createWifiNodeFn({
      ...data,
      tenantId: getTenantId(),
      createdBy: getUserUid(),
    });

    const resultData = (
      result as unknown as { data: { success: boolean; nodeId?: string; error?: string } }
    ).data;
    return resultData;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create Wi-Fi node',
    };
  }
}

export async function updateWifiNode(
  nodeId: string,
  data: Partial<WifiNodeFormData>,
): Promise<{ success: boolean; error?: string }> {
  try {
    const db = getFirebaseFirestore();
    const tenantId = getTenantId();
    const docRef = doc(db, 'tenants', tenantId, 'wifiNodes', nodeId);

    await updateDoc(docRef, {
      ...data,
      updatedAt: new Date().toISOString(),
    });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update Wi-Fi node',
    };
  }
}

export async function disableWifiNode(
  nodeId: string,
): Promise<{ success: boolean; error?: string }> {
  return updateWifiNode(nodeId, { status: 'inactive' });
}

export async function fetchShifts(
  filters: FilterState,
  pagination: PaginationState,
  sort: SortState,
): Promise<{ shifts: (AssignedShiftDoc & { id: string })[]; total: number }> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();
  const scopedBranchIds = getScopedBranchIds();
  const role = getUserRole();

  let q = query(
    collection(db, 'tenants', tenantId, 'assignedShifts'),
    orderBy(sort.column === 'shiftStartAt' ? 'shiftStartAt' : sort.column, sort.direction),
  );

  if (role === 'Manager' && scopedBranchIds.length > 0) {
    q = query(q, where('branchId', 'in', scopedBranchIds));
  }

  if (filters.employeeId) {
    q = query(q, where('employeeId', '==', filters.employeeId));
  }

  if (filters.branchId) {
    q = query(q, where('branchId', '==', filters.branchId));
  }

  if (filters.dateFrom) {
    q = query(q, where('shiftStartAt', '>=', filters.dateFrom));
  }

  if (filters.dateTo) {
    q = query(q, where('shiftEndAt', '<=', filters.dateTo));
  }

  const snapshot = await getDocs(q);
  const shifts = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
  const total = shifts.length;
  const start = (pagination.page - 1) * pagination.pageSize;

  return { shifts: shifts.slice(start, start + pagination.pageSize), total };
}

export async function createShift(
  data: ShiftFormData,
): Promise<{ success: boolean; shiftId?: string; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const createShiftFn = httpsCallable(functions, 'createShift');
    const result = await createShiftFn({
      ...data,
      tenantId: getTenantId(),
      createdBy: getUserUid(),
    });

    const resultData = (
      result as unknown as { data: { success: boolean; shiftId?: string; error?: string } }
    ).data;
    return resultData;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create shift',
    };
  }
}

export async function fetchHolidays(
  filters: FilterState,
  pagination: PaginationState,
  sort: SortState,
): Promise<{ holidays: (HolidayDoc & { id: string })[]; total: number }> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();

  let q = query(
    collection(db, 'tenants', tenantId, 'holidays'),
    orderBy(sort.column === 'date' ? 'date' : sort.column, sort.direction),
  );

  if (filters.status) {
    q = query(q, where('status', '==', filters.status));
  }

  const snapshot = await getDocs(q);
  let holidays = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));

  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    holidays = holidays.filter((h) => h.name.toLowerCase().includes(searchLower));
  }

  const total = holidays.length;
  const start = (pagination.page - 1) * pagination.pageSize;
  holidays = holidays.slice(start, start + pagination.pageSize);

  return { holidays, total };
}

export async function createHoliday(
  data: HolidayFormData,
): Promise<{ success: boolean; holidayId?: string; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const createHolidayFn = httpsCallable(functions, 'createHoliday');
    const result = await createHolidayFn({
      ...data,
      tenantId: getTenantId(),
      createdBy: getUserUid(),
    });

    const resultData = (
      result as unknown as { data: { success: boolean; holidayId?: string; error?: string } }
    ).data;
    return resultData;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create holiday',
    };
  }
}

export async function updateHoliday(
  holidayId: string,
  data: Partial<HolidayFormData>,
): Promise<{ success: boolean; error?: string }> {
  try {
    const db = getFirebaseFirestore();
    const tenantId = getTenantId();
    const docRef = doc(db, 'tenants', tenantId, 'holidays', holidayId);

    await updateDoc(docRef, data);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update holiday',
    };
  }
}

export async function deactivateHoliday(
  holidayId: string,
): Promise<{ success: boolean; error?: string }> {
  return updateHoliday(holidayId, { status: 'inactive' });
}

export async function fetchPolicy(): Promise<AttendancePolicyDoc | null> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();

  const snapshot = await getDocs(collection(db, 'tenants', tenantId, 'policies'));
  if (snapshot.empty) return null;

  return snapshot.docs[0].data() as AttendancePolicyDoc;
}

export async function updatePolicy(
  data: PolicyFormData,
): Promise<{ success: boolean; error?: string }> {
  try {
    const functions = getFirebaseFunctions();
    const updatePolicyFn = httpsCallable(functions, 'updatePolicy');
    const result = await updatePolicyFn({
      ...data,
      tenantId: getTenantId(),
      updatedBy: getUserUid(),
    });

    const resultData = (result as unknown as { data: { success: boolean; error?: string } }).data;
    return resultData;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update policy',
    };
  }
}

export async function fetchBranchesForDropdown(): Promise<{ id: string; name: string }[]> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();
  const scopedBranchIds = getScopedBranchIds();
  const role = getUserRole();

  let q = query(collection(db, 'tenants', tenantId, 'branches'), where('status', '==', 'active'));

  if (role === 'Manager' && scopedBranchIds.length > 0) {
    q = query(q, where('__name__', 'in', scopedBranchIds));
  }

  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, name: d.data().name }));
}

export async function fetchEmployeesForDropdown(
  branchId?: string,
): Promise<{ id: string; fullName: string; employeeCode: string }[]> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();
  const scopedBranchIds = getScopedBranchIds();
  const role = getUserRole();

  let q = query(collection(db, 'tenants', tenantId, 'employees'), where('status', '==', 'active'));

  if (role === 'Manager' && scopedBranchIds.length > 0 && branchId) {
    q = query(q, where('primaryBranchId', 'in', scopedBranchIds));
  } else if (branchId) {
    q = query(q, where('primaryBranchId', '==', branchId));
  }

  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({
    id: d.id,
    fullName: d.data().fullName,
    employeeCode: d.data().employeeCode,
  }));
}
