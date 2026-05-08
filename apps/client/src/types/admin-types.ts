import type { Role } from '@attendance/contracts';

export interface AdminSidebarItem {
  key: string;
  labelKey: string;
  icon: string;
  path: string;
  badge?: number;
}

export interface AdminOverviewStats {
  totalEmployees: number;
  activeEmployees: number;
  totalBranches: number;
  activeBranches: number;
  todayCheckIns: number;
  todayCheckOuts: number;
  pendingRequests: number;
  recentSessions: number;
}

export interface FilterState {
  branchId?: string;
  employeeId?: string;
  status?: string;
  finalizationState?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
}

export interface SortState {
  column: string;
  direction: 'asc' | 'desc';
}

export type EntityStatus = 'active' | 'inactive' | 'terminated';

export interface EmployeeFormData {
  employeeCode: string;
  fullName: string;
  authEmail: string;
  primaryBranchId: string;
  status: EntityStatus;
  weeklyOffDays: string[];
  profilePhotoUrl?: string;
  operationalNotes?: string;
}

export interface BranchFormData {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  geofenceRadiusMeters: number;
  timezone: string;
  status: 'active' | 'inactive';
}

export interface WifiNodeFormData {
  bssid: string;
  label: string;
  branchId: string;
  status: 'active' | 'inactive';
}

export interface ShiftFormData {
  employeeId: string;
  branchId: string;
  shiftStartAt: string;
  shiftEndAt: string;
  graceMinutes: number;
  autoCheckoutAfterMinutes: number;
}

export interface HolidayFormData {
  date: string;
  name: string;
  status: 'active' | 'inactive';
}

export interface PolicyFormData {
  graceMinutesDefault: number;
  duplicateWindowMinutes: number;
  offlineMaxAgeHours: number;
  autoCheckoutAfterMinutes: number;
  overtimeRoundingMode: 'exact_minutes' | 'round_up' | 'round_down';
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

export interface RequestReviewData {
  requestId: string;
  requestType: 'DEVICE_CHANGE' | 'ATTENDANCE_ADJUSTMENT';
  employeeId: string;
  employeeName: string;
  reason: string;
  status: string;
  currentApproverRole: string;
  requestedDevice?: { newDeviceId: string };
  requestedAdjustment?: {
    requestedCheckInAt: string | null;
    requestedCheckOutAt: string | null;
  };
  targetSessionId?: string;
  createdAt: string;
  timeline: Array<{
    type: string;
    actorUid: string;
    actorRole: Role;
    note: string;
    createdAt: string;
  }>;
}

export interface ReportFilterState extends FilterState {
  reportType: 'daily' | 'monthly';
  groupBy: 'branch' | 'employee' | 'date';
}

export interface DailySummaryRow {
  date: string;
  branchId: string;
  branchName: string;
  totalEmployees: number;
  checkedIn: number;
  checkedOut: number;
  lateCount: number;
  earlyLeaveCount: number;
  overtimeMinutes: number;
  totalWorkedMinutes: number;
}

export interface MonthlyOvertimeRow {
  employeeId: string;
  employeeName: string;
  branchName: string;
  regularMinutes: number;
  overtimeMinutes: number;
  totalMinutes: number;
  daysWorked: number;
}

export interface ExportOptions {
  format: 'csv' | 'pdf';
  includeHeaders: boolean;
  dateFormat: string;
}
