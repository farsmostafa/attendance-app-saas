import { describe, it, expect, beforeEach } from 'vitest';
import { verifyAttendanceEvent, type VerificationContext } from './attendance-verification';
import type {
  AttendanceEventType,
  EmployeeDoc,
  AssignedShiftDoc,
  BranchDoc,
  AttendancePolicyDoc,
  WifiNodeDoc,
  Location,
} from '@attendance/contracts';

function createMockContext(overrides?: Partial<VerificationContext>): VerificationContext {
  const baseShift: AssignedShiftDoc = {
    employeeId: 'emp1',
    branchId: 'branch1',
    shiftStartAt: '2026-05-08T08:00:00Z',
    shiftEndAt: '2026-05-08T16:00:00Z',
    graceMinutes: 15,
    autoCheckoutAfterMinutes: 60,
    status: 'scheduled',
    source: 'manual_assignment',
    createdAt: '2026-05-07T10:00:00Z',
    updatedAt: '2026-05-07T10:00:00Z',
  };

  const baseBranch: BranchDoc = {
    name: 'Main Branch',
    status: 'active',
    address: '123 Main St',
    location: { lat: 30.0444, lng: 31.2357 },
    geofenceRadiusMeters: 100,
    timezone: 'Africa/Cairo',
    policyOverrides: null,
    createdAt: '2026-05-01T00:00:00Z',
    updatedAt: '2026-05-01T00:00:00Z',
  };

  const basePolicy: AttendancePolicyDoc = {
    graceMinutesDefault: 15,
    duplicateWindowMinutes: 2,
    offlineMaxAgeHours: 24,
    autoCheckoutAfterMinutes: 60,
    overtimeRoundingMode: 'exact_minutes',
    invalidSequenceHandling: 'reject_immediately',
    mobileVerification: {
      requireDevice: true,
      requireBssid: true,
      requireLocation: true,
    },
    webVerification: {
      requireDevice: true,
      requireLocation: true,
      requireAppCheck: false,
    },
    updatedAt: '2026-05-01T00:00:00Z',
    updatedBy: 'owner1',
  };

  const baseEmployee: EmployeeDoc = {
    employeeCode: 'EMP001',
    fullName: 'John Doe',
    status: 'active',
    memberUid: 'member1',
    primaryBranchId: 'branch1',
    weeklyOffConfig: { days: [] },
    profilePhotoUrl: null,
    operationalNotes: null,
    currentDevice: {
      deviceId: 'device1',
      boundAt: '2026-05-01T00:00:00Z',
      boundBy: 'member1',
      status: 'bound',
    },
    createdAt: '2026-05-01T00:00:00Z',
    updatedAt: '2026-05-01T00:00:00Z',
  };

  return {
    employee: baseEmployee,
    shift: baseShift,
    branch: baseBranch,
    policy: basePolicy,
    wifiNodes: [
      {
        bssid: 'AA:BB:CC:DD:EE:FF',
        label: 'Main WiFi',
        status: 'active',
        createdAt: '2026-05-01T00:00:00Z',
        updatedAt: '2026-05-01T00:00:00Z',
      },
    ],
    existingSession: {
      status: 'none',
      lastEventAt: null,
      lastEventType: null,
    },
    recentEventTimestamps: [],
    ...overrides,
  };
}

describe('verifyAttendanceEvent', () => {
  describe('Step 3: Duplicate detection', () => {
    it('should reject duplicate CHECK_IN within 2-minute window', () => {
      const context = createMockContext({
        existingSession: {
          status: 'open',
          lastEventAt: '2026-05-08T08:00:00Z',
          lastEventType: 'CHECK_IN',
        },
        recentEventTimestamps: ['2026-05-08T08:00:00Z'],
      });

      const result = verifyAttendanceEvent({
        eventType: 'CHECK_IN',
        deviceId: 'device1',
        platform: 'mobile',
        clientTimestamp: '2026-05-08T08:01:00Z',
        serverReceivedAt: '2026-05-08T08:01:30Z',
        location: { lat: 30.0444, lng: 31.2357 },
        bssid: 'AA:BB:CC:DD:EE:FF',
        appCheckToken: null,
        context,
        isOffline: false,
      });

      expect(result.state).toBe('Rejected');
      expect(result.reasonCode).toBe('DUPLICATE_EVENT');
    });

    it('should allow CHECK_IN after 2-minute window', () => {
      const context = createMockContext({
        existingSession: {
          status: 'open',
          lastEventAt: '2026-05-08T08:00:00Z',
          lastEventType: 'CHECK_IN',
        },
        recentEventTimestamps: ['2026-05-08T08:00:00Z'],
      });

      const result = verifyAttendanceEvent({
        eventType: 'CHECK_IN',
        deviceId: 'device1',
        platform: 'mobile',
        clientTimestamp: '2026-05-08T08:03:00Z',
        serverReceivedAt: '2026-05-08T08:03:30Z',
        location: { lat: 30.0444, lng: 31.2357 },
        bssid: 'AA:BB:CC:DD:EE:FF',
        appCheckToken: null,
        context,
        isOffline: false,
      });

      expect(result.reasonCode).not.toBe('DUPLICATE_EVENT');
    });
  });

  describe('Step 4: Event sequence validation', () => {
    it('should reject CHECK_OUT without prior CHECK_IN', () => {
      const context = createMockContext({
        existingSession: {
          status: 'none',
          lastEventAt: null,
          lastEventType: null,
        },
      });

      const result = verifyAttendanceEvent({
        eventType: 'CHECK_OUT',
        deviceId: 'device1',
        platform: 'mobile',
        clientTimestamp: '2026-05-08T16:00:00Z',
        serverReceivedAt: '2026-05-08T16:00:30Z',
        location: { lat: 30.0444, lng: 31.2357 },
        bssid: 'AA:BB:CC:DD:EE:FF',
        appCheckToken: null,
        context,
        isOffline: false,
      });

      expect(result.state).toBe('Rejected');
      expect(result.reasonCode).toBe('INVALID_SEQUENCE');
    });

    it('should allow CHECK_OUT after CHECK_IN', () => {
      const context = createMockContext({
        existingSession: {
          status: 'open',
          lastEventAt: '2026-05-08T08:00:00Z',
          lastEventType: 'CHECK_IN',
        },
      });

      const result = verifyAttendanceEvent({
        eventType: 'CHECK_OUT',
        deviceId: 'device1',
        platform: 'mobile',
        clientTimestamp: '2026-05-08T16:00:00Z',
        serverReceivedAt: '2026-05-08T16:00:30Z',
        location: { lat: 30.0444, lng: 31.2357 },
        bssid: 'AA:BB:CC:DD:EE:FF',
        appCheckToken: null,
        context,
        isOffline: false,
      });

      expect(result.state).not.toBe('Rejected');
      expect(result.reasonCode).not.toBe('INVALID_SEQUENCE');
    });
  });

  describe('Step 5: Platform policy evaluation', () => {
    it('should reject on device mismatch', () => {
      const context = createMockContext();

      const result = verifyAttendanceEvent({
        eventType: 'CHECK_IN',
        deviceId: 'wrong-device',
        platform: 'mobile',
        clientTimestamp: '2026-05-08T08:00:00Z',
        serverReceivedAt: '2026-05-08T08:00:30Z',
        location: { lat: 30.0444, lng: 31.2357 },
        bssid: 'AA:BB:CC:DD:EE:FF',
        appCheckToken: null,
        context,
        isOffline: false,
      });

      expect(result.state).toBe('Rejected');
      expect(result.reasonCode).toBe('DEVICE_MISMATCH');
    });

    it('should reject when outside geofence', () => {
      const context = createMockContext();

      const result = verifyAttendanceEvent({
        eventType: 'CHECK_IN',
        deviceId: 'device1',
        platform: 'mobile',
        clientTimestamp: '2026-05-08T08:00:00Z',
        serverReceivedAt: '2026-05-08T08:00:30Z',
        location: { lat: 40.7128, lng: -74.006 }, // Far from branch
        bssid: 'AA:BB:CC:DD:EE:FF',
        appCheckToken: null,
        context,
        isOffline: false,
      });

      expect(result.state).toBe('Rejected');
      expect(result.reasonCode).toBe('OUTSIDE_GEOFENCE');
    });

    it('should reject when BSSID not allowed', () => {
      const context = createMockContext();

      const result = verifyAttendanceEvent({
        eventType: 'CHECK_IN',
        deviceId: 'device1',
        platform: 'mobile',
        clientTimestamp: '2026-05-08T08:00:00Z',
        serverReceivedAt: '2026-05-08T08:00:30Z',
        location: { lat: 30.0444, lng: 31.2357 },
        bssid: 'FF:FF:FF:FF:FF:FF', // Not in allowlist
        appCheckToken: null,
        context,
        isOffline: false,
      });

      expect(result.state).toBe('Rejected');
      expect(result.reasonCode).toBe('BSSID_NOT_ALLOWED');
    });
  });

  describe('Offline event validation', () => {
    it('should reject offline event older than 24 hours', () => {
      const context = createMockContext();

      const result = verifyAttendanceEvent({
        eventType: 'CHECK_IN',
        deviceId: 'device1',
        platform: 'mobile',
        clientTimestamp: '2026-05-07T08:00:00Z', // 24+ hours ago
        serverReceivedAt: '2026-05-08T08:00:30Z',
        location: { lat: 30.0444, lng: 31.2357 },
        bssid: 'AA:BB:CC:DD:EE:FF',
        appCheckToken: null,
        context,
        isOffline: true,
      });

      expect(result.state).toBe('Rejected');
      expect(result.reasonCode).toBe('OFFLINE_TOO_OLD');
    });
  });

  describe('Step 7: Session summary calculation', () => {
    it('should calculate session totals on CHECK_OUT', () => {
      const context = createMockContext({
        existingSession: {
          status: 'open',
          lastEventAt: '2026-05-08T08:00:00Z',
          lastEventType: 'CHECK_IN',
        },
      });

      const result = verifyAttendanceEvent({
        eventType: 'CHECK_OUT',
        deviceId: 'device1',
        platform: 'mobile',
        clientTimestamp: '2026-05-08T16:00:00Z',
        serverReceivedAt: '2026-05-08T16:00:30Z',
        location: { lat: 30.0444, lng: 31.2357 },
        bssid: 'AA:BB:CC:DD:EE:FF',
        appCheckToken: null,
        context,
        isOffline: false,
      });

      expect(result.state).toBe('Final');
      expect(result.sessionUpdates).not.toBeNull();
      expect(result.sessionUpdates?.workedMinutes).toBe(480); // 8 hours
      expect(result.sessionUpdates?.finalizationState).toBe('Final');
    });

    it('should record CHECK_IN and set pending verification', () => {
      const context = createMockContext();

      const result = verifyAttendanceEvent({
        eventType: 'CHECK_IN',
        deviceId: 'device1',
        platform: 'mobile',
        clientTimestamp: '2026-05-08T08:05:00Z', // 5 min late
        serverReceivedAt: '2026-05-08T08:05:30Z',
        location: { lat: 30.0444, lng: 31.2357 },
        bssid: 'AA:BB:CC:DD:EE:FF',
        appCheckToken: null,
        context,
        isOffline: false,
      });

      expect(result.state).toBe('Final');
      expect(result.sessionUpdates).not.toBeNull();
      expect(result.sessionUpdates?.lateMinutes).toBe(0); // Within grace period
      expect(result.sessionUpdates?.finalizationState).toBe('PendingVerification');
    });
  });
});
