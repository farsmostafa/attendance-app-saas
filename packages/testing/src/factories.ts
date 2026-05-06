import type {
  EmployeeDoc,
  MemberDoc,
  BranchDoc,
  AssignedShiftDoc,
  AttendanceEventDoc,
  AttendanceSessionDoc,
  RequestDoc,
  TenantDoc,
  HolidayDoc,
  AttendancePolicyDoc,
  WifiNodeDoc,
  AuditEntryDoc,
} from '@attendance/contracts';

let counter = 0;

function nextId(prefix = 'test'): string {
  counter += 1;
  return `${prefix}-${counter}`;
}

function now(): string {
  return new Date().toISOString();
}

export function createTestTenant(overrides: Partial<TenantDoc> = {}): TenantDoc {
  return {
    tenantId: nextId('tenant'),
    name: 'Test Tenant',
    slug: 'test-tenant',
    status: 'active',
    defaultLocale: 'en',
    ownerMemberUid: nextId('uid'),
    createdAt: now(),
    createdBy: nextId('uid'),
    ...overrides,
  };
}

export function createTestMember(overrides: Partial<MemberDoc> = {}): MemberDoc {
  return {
    uid: nextId('uid'),
    role: 'Employee',
    status: 'active',
    employeeId: null,
    displayName: 'Test Member',
    email: `test-${counter}@example.com`,
    scope: { branchIds: [], departmentIds: [] },
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  };
}

export function createTestBranch(overrides: Partial<BranchDoc> = {}): BranchDoc {
  return {
    name: 'Test Branch',
    status: 'active',
    address: '123 Test St',
    location: { lat: 24.7136, lng: 46.6753 },
    geofenceRadiusMeters: 100,
    timezone: 'Asia/Riyadh',
    policyOverrides: null,
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  };
}

export function createTestWifiNode(overrides: Partial<WifiNodeDoc> = {}): WifiNodeDoc {
  return {
    bssid: '00:11:22:33:44:55',
    label: 'Test AP',
    status: 'active',
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  };
}

export function createTestEmployee(overrides: Partial<EmployeeDoc> = {}): EmployeeDoc {
  return {
    employeeCode: nextId('emp'),
    fullName: 'Test Employee',
    status: 'active',
    memberUid: nextId('uid'),
    primaryBranchId: nextId('branch'),
    weeklyOffConfig: { days: ['friday', 'saturday'] },
    profilePhotoUrl: null,
    operationalNotes: null,
    currentDevice: null,
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  };
}

export function createTestShift(overrides: Partial<AssignedShiftDoc> = {}): AssignedShiftDoc {
  return {
    employeeId: nextId('emp'),
    branchId: nextId('branch'),
    shiftStartAt: '2026-05-06T09:00:00Z',
    shiftEndAt: '2026-05-06T17:00:00Z',
    graceMinutes: 15,
    autoCheckoutAfterMinutes: 60,
    status: 'scheduled',
    source: 'manual_assignment',
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  };
}

export function createTestAttendanceEvent(
  overrides: Partial<AttendanceEventDoc> = {},
): AttendanceEventDoc {
  return {
    eventId: nextId('event'),
    eventType: 'CHECK_IN',
    employeeId: nextId('emp'),
    shiftId: nextId('shift'),
    branchId: nextId('branch'),
    deviceId: nextId('device'),
    platform: 'mobile',
    clientTimestamp: now(),
    serverReceivedAt: now(),
    verificationState: 'Final',
    verificationSnapshot: {
      deviceMatched: true,
      locationMatched: true,
      wifiMatched: true,
      appCheckPassed: true,
    },
    reasonCode: null,
    idempotencyKey: nextId('idem'),
    adjustmentRequestId: null,
    adjustmentPayload: null,
    ...overrides,
  };
}

export function createTestAttendanceSession(
  overrides: Partial<AttendanceSessionDoc> = {},
): AttendanceSessionDoc {
  return {
    employeeId: nextId('emp'),
    shiftId: nextId('shift'),
    branchId: nextId('branch'),
    status: 'open',
    checkInAt: now(),
    checkOutAt: null,
    lastVerifiedPresenceAt: null,
    lateMinutes: 0,
    earlyLeaveMinutes: 0,
    overtimeMinutes: 0,
    workedMinutes: 0,
    finalizationState: 'PendingVerification',
    lastEventId: nextId('event'),
    rejectionReasonCode: null,
    adjustedFromSessionId: null,
    updatedAt: now(),
    ...overrides,
  };
}

export function createTestRequest(overrides: Partial<RequestDoc> = {}): RequestDoc {
  return {
    requestType: 'ATTENDANCE_ADJUSTMENT',
    employeeId: nextId('emp'),
    submittedByUid: nextId('uid'),
    status: 'pending_manager_or_hr',
    currentApproverRole: 'ManagerOrHR',
    reason: 'Test reason',
    attachments: [],
    targetSessionId: null,
    requestedDevice: null,
    requestedAdjustment: null,
    finalDecisionAt: null,
    finalDecisionBy: null,
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  };
}

export function createTestHoliday(overrides: Partial<HolidayDoc> = {}): HolidayDoc {
  return {
    date: '2026-12-25',
    name: 'Test Holiday',
    status: 'active',
    createdBy: nextId('uid'),
    createdAt: now(),
    ...overrides,
  };
}

export function createTestPolicy(overrides: Partial<AttendancePolicyDoc> = {}): AttendancePolicyDoc {
  return {
    graceMinutesDefault: 15,
    duplicateWindowMinutes: 5,
    offlineMaxAgeHours: 24,
    autoCheckoutAfterMinutes: 60,
    overtimeRoundingMode: 'exact_minutes',
    invalidSequenceHandling: 'reject_immediately',
    mobileVerification: {
      requireDevice: true,
      requireBssid: false,
      requireLocation: true,
    },
    webVerification: {
      requireDevice: true,
      requireLocation: true,
      requireAppCheck: true,
    },
    updatedAt: now(),
    updatedBy: nextId('uid'),
    ...overrides,
  };
}

export function createTestAuditEntry(overrides: Partial<AuditEntryDoc> = {}): AuditEntryDoc {
  return {
    actorUid: nextId('uid'),
    actorRole: 'Owner',
    actionType: 'EMPLOYEE_CREATE',
    targetType: 'employee',
    targetId: nextId('emp'),
    reason: null,
    before: null,
    after: null,
    serverTimestamp: now(),
    sourcePlatform: 'web',
    ...overrides,
  };
}

export function resetCounter(): void {
  counter = 0;
}

export function createTestTimestamp(offsetMinutes = 0): string {
  const date = new Date();
  date.setMinutes(date.getMinutes() + offsetMinutes);
  return date.toISOString();
}

export function createTestDate(offsetMinutes = 0): Date {
  const date = new Date();
  date.setMinutes(date.getMinutes() + offsetMinutes);
  return date;
}
