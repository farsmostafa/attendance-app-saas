import { collection, query, where, orderBy, getDocs, limit } from 'firebase/firestore';
import { getFirebaseFirestore } from './auth-service';
import { httpsCallable } from 'firebase/functions';
import { getFirebaseFunctions } from './auth-service';
import { useAuthStore } from '../stores/auth-store';
import type { AttendanceSessionDoc } from '@attendance/contracts';
import type {
  FilterState,
  PaginationState,
  SortState,
  DailySummaryRow,
  MonthlyOvertimeRow,
  ExportOptions,
} from '../types/admin-types';

const getTenantId = (): string => {
  const user = useAuthStore.getState().user;
  if (!user?.tenantId) throw new Error('User not authenticated');
  return user.tenantId;
};

const getScopedBranchIds = (): string[] => {
  const user = useAuthStore.getState().user;
  return user?.scope?.branchIds || [];
};

const getUserRole = (): string => {
  const user = useAuthStore.getState().user;
  return user?.role || 'Employee';
};

export interface AttendanceSessionRow {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  branchId: string;
  branchName: string;
  shiftId: string;
  status: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  workedMinutes: number;
  lateMinutes: number;
  earlyLeaveMinutes: number;
  overtimeMinutes: number;
  finalizationState: string;
  rejectionReasonCode: string | null;
  updatedAt: string;
}

export async function fetchAttendanceSessions(
  filters: FilterState,
  pagination: PaginationState,
  sort: SortState,
): Promise<{ sessions: AttendanceSessionRow[]; total: number }> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();
  const scopedBranchIds = getScopedBranchIds();
  const role = getUserRole();

  let q = query(
    collection(db, 'tenants', tenantId, 'attendanceSessions'),
    orderBy(sort.column, sort.direction),
  );

  if (role === 'Manager' && scopedBranchIds.length > 0) {
    q = query(q, where('branchId', 'in', scopedBranchIds));
  }

  if (filters.branchId) {
    q = query(q, where('branchId', '==', filters.branchId));
  }

  if (filters.employeeId) {
    q = query(q, where('employeeId', '==', filters.employeeId));
  }

  if (filters.status) {
    q = query(q, where('status', '==', filters.status));
  }

  if (filters.finalizationState) {
    q = query(q, where('finalizationState', '==', filters.finalizationState));
  }

  if (filters.dateFrom) {
    q = query(q, where('updatedAt', '>=', filters.dateFrom));
  }

  if (filters.dateTo) {
    q = query(q, where('updatedAt', '<=', filters.dateTo));
  }

  const snapshot = await getDocs(q);
  let sessions: AttendanceSessionRow[] = [];

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data() as AttendanceSessionDoc;

    let employeeName = 'Unknown';
    let employeeCode = 'Unknown';
    try {
      const empDoc = await getDocs(
        query(
          collection(db, 'tenants', tenantId, 'employees'),
          where('__name__', '==', data.employeeId),
          limit(1),
        ),
      );
      if (!empDoc.empty) {
        const empData = empDoc.docs[0].data();
        employeeName = empData.fullName;
        employeeCode = empData.employeeCode;
      }
    } catch {
      // Employee might not exist
    }

    let branchName = 'Unknown';
    try {
      const branchDoc = await getDocs(
        query(
          collection(db, 'tenants', tenantId, 'branches'),
          where('__name__', '==', data.branchId),
          limit(1),
        ),
      );
      if (!branchDoc.empty) {
        branchName = branchDoc.docs[0].data().name;
      }
    } catch {
      // Branch might not exist
    }

    sessions.push({
      id: docSnap.id,
      employeeId: data.employeeId,
      employeeName,
      employeeCode,
      branchId: data.branchId,
      branchName,
      shiftId: data.shiftId,
      status: data.status,
      checkInAt: data.checkInAt,
      checkOutAt: data.checkOutAt,
      workedMinutes: data.workedMinutes,
      lateMinutes: data.lateMinutes,
      earlyLeaveMinutes: data.earlyLeaveMinutes,
      overtimeMinutes: data.overtimeMinutes,
      finalizationState: data.finalizationState,
      rejectionReasonCode: data.rejectionReasonCode,
      updatedAt: data.updatedAt,
    });
  }

  // Client-side search filter
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    sessions = sessions.filter(
      (s) =>
        s.employeeName.toLowerCase().includes(searchLower) ||
        s.employeeCode.toLowerCase().includes(searchLower) ||
        s.branchName.toLowerCase().includes(searchLower),
    );
  }

  const total = sessions.length;
  const start = (pagination.page - 1) * pagination.pageSize;
  sessions = sessions.slice(start, start + pagination.pageSize);

  return { sessions, total };
}

export async function fetchDailySummary(
  dateFrom: string,
  dateTo: string,
  branchId?: string,
): Promise<DailySummaryRow[]> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();
  const scopedBranchIds = getScopedBranchIds();
  const role = getUserRole();

  let q = query(
    collection(db, 'tenants', tenantId, 'attendanceSessions'),
    where('finalizationState', '==', 'Final'),
    where('updatedAt', '>=', dateFrom),
    where('updatedAt', '<=', dateTo),
  );

  if (role === 'Manager' && scopedBranchIds.length > 0) {
    q = query(q, where('branchId', 'in', scopedBranchIds));
  }

  if (branchId) {
    q = query(q, where('branchId', '==', branchId));
  }

  const snapshot = await getDocs(q);
  const summaryMap = new Map<string, DailySummaryRow>();

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data() as AttendanceSessionDoc;
    const date = data.checkInAt?.split('T')[0] || data.updatedAt.split('T')[0];
    const key = `${date}-${data.branchId}`;

    let summary = summaryMap.get(key);
    if (!summary) {
      let branchName = 'Unknown';
      try {
        const branchDoc = await getDocs(
          query(
            collection(db, 'tenants', tenantId, 'branches'),
            where('__name__', '==', data.branchId),
            limit(1),
          ),
        );
        if (!branchDoc.empty) {
          branchName = branchDoc.docs[0].data().name;
        }
      } catch {}

      summary = {
        date,
        branchId: data.branchId,
        branchName,
        totalEmployees: 0,
        checkedIn: 0,
        checkedOut: 0,
        lateCount: 0,
        earlyLeaveCount: 0,
        overtimeMinutes: 0,
        totalWorkedMinutes: 0,
      };
      summaryMap.set(key, summary);
    }

    summary.totalEmployees++;
    if (data.checkInAt) summary.checkedIn++;
    if (data.checkOutAt) summary.checkedOut++;
    if (data.lateMinutes > 0) summary.lateCount++;
    if (data.earlyLeaveMinutes > 0) summary.earlyLeaveCount++;
    summary.overtimeMinutes += data.overtimeMinutes;
    summary.totalWorkedMinutes += data.workedMinutes;
  }

  return Array.from(summaryMap.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export async function fetchMonthlyOvertime(
  year: number,
  month: number,
  branchId?: string,
): Promise<MonthlyOvertimeRow[]> {
  const db = getFirebaseFirestore();
  const tenantId = getTenantId();
  const scopedBranchIds = getScopedBranchIds();
  const role = getUserRole();

  const dateFrom = `${year}-${String(month).padStart(2, '0')}-01T00:00:00Z`;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const dateTo = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01T00:00:00Z`;

  let q = query(
    collection(db, 'tenants', tenantId, 'attendanceSessions'),
    where('finalizationState', '==', 'Final'),
    where('updatedAt', '>=', dateFrom),
    where('updatedAt', '<', dateTo),
  );

  if (role === 'Manager' && scopedBranchIds.length > 0) {
    q = query(q, where('branchId', 'in', scopedBranchIds));
  }

  if (branchId) {
    q = query(q, where('branchId', '==', branchId));
  }

  const snapshot = await getDocs(q);
  const overtimeMap = new Map<string, MonthlyOvertimeRow>();

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data() as AttendanceSessionDoc;
    const key = data.employeeId;

    let row = overtimeMap.get(key);
    if (!row) {
      let employeeName = 'Unknown';
      let branchName = 'Unknown';
      try {
        const empDoc = await getDocs(
          query(
            collection(db, 'tenants', tenantId, 'employees'),
            where('__name__', '==', data.employeeId),
            limit(1),
          ),
        );
        if (!empDoc.empty) {
          const empData = empDoc.docs[0].data();
          employeeName = empData.fullName;
          const empBranchId = empData.primaryBranchId;
          const branchDoc = await getDocs(
            query(
              collection(db, 'tenants', tenantId, 'branches'),
              where('__name__', '==', empBranchId),
              limit(1),
            ),
          );
          if (!branchDoc.empty) {
            branchName = branchDoc.docs[0].data().name;
          }
        }
      } catch {}

      row = {
        employeeId: data.employeeId,
        employeeName,
        branchName,
        regularMinutes: 0,
        overtimeMinutes: 0,
        totalMinutes: 0,
        daysWorked: 0,
      };
      overtimeMap.set(key, row);
    }

    const shiftMinutes = 480; // 8 hours default
    const regularMins = Math.min(data.workedMinutes, shiftMinutes);
    row.regularMinutes += regularMins;
    row.overtimeMinutes += data.overtimeMinutes;
    row.totalMinutes += data.workedMinutes;
    row.daysWorked++;
  }

  return Array.from(overtimeMap.values()).sort((a, b) => b.overtimeMinutes - a.overtimeMinutes);
}

export function generateCsvContent(
  data: Record<string, unknown>[],
  columns: { key: string; header: string }[],
): string {
  const headers = columns.map((c) => `"${c.header}"`).join(',');
  const rows = data.map((row) =>
    columns
      .map((c) => {
        const value = row[c.key];
        const stringValue = value === null || value === undefined ? '' : String(value);
        return `"${stringValue.replace(/"/g, '""')}"`;
      })
      .join(','),
  );

  return [headers, ...rows].join('\n');
}

export function downloadCsv(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function generatePdfReport(
  reportType: 'sessions' | 'daily' | 'monthly',
  data: Record<string, unknown>[],
  title: string,
): Promise<Blob> {
  const functions = getFirebaseFunctions();
  const generatePdfFn = httpsCallable(functions, 'generatePdfReport');

  const result = await generatePdfFn({
    reportType,
    data,
    title,
    tenantId: getTenantId(),
  });

  const resultData = (result as unknown as { data: { pdfBase64: string } }).data;
  const binaryString = atob(resultData.pdfBase64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  return new Blob([bytes], { type: 'application/pdf' });
}

export function downloadPdf(blob: Blob, filename: string): void {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
