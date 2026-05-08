import type {
  AttendanceEventType,
  VerificationState,
  RejectionReasonCode,
  AttendancePolicyDoc,
  AssignedShiftDoc,
  EmployeeDoc,
  BranchDoc,
  WifiNodeDoc,
  Location,
  VerificationSnapshot,
} from '@attendance/contracts';
import {
  calculateLateMinutes,
  calculateEarlyLeaveMinutes,
  calculateOvertimeMinutes,
  calculateWorkedMinutes,
} from './calculators';
import { verifyDeviceMatch, verifyGeofence, verifyBssid, verifyLocation } from './verifiers';
import { isValidEventSequence, isDuplicateEvent, isOfflineEventValid } from './validators';

export interface VerificationContext {
  employee: EmployeeDoc;
  shift: AssignedShiftDoc;
  branch: BranchDoc;
  policy: AttendancePolicyDoc;
  wifiNodes: WifiNodeDoc[];
  existingSession: {
    status: 'none' | 'open' | 'closed';
    lastEventAt: string | null;
    lastEventType: AttendanceEventType | null;
  };
  recentEventTimestamps: string[];
}

export interface VerificationResult {
  state: VerificationState;
  reasonCode: RejectionReasonCode | null;
  verificationSnapshot: VerificationSnapshot;
  sessionUpdates: {
    checkInAt: string | null;
    checkOutAt: string | null;
    lastVerifiedPresenceAt: string | null;
    lateMinutes: number;
    earlyLeaveMinutes: number;
    overtimeMinutes: number;
    workedMinutes: number;
    finalizationState: 'PendingVerification' | 'Final' | 'Rejected' | 'Adjusted';
    rejectionReasonCode: RejectionReasonCode | null;
  } | null;
}

export function verifyAttendanceEvent(params: {
  eventType: AttendanceEventType;
  deviceId: string;
  platform: 'mobile' | 'web';
  clientTimestamp: string;
  serverReceivedAt: string;
  location: Location | null;
  bssid: string | null;
  appCheckToken: string | null;
  context: VerificationContext;
  isOffline: boolean;
}): VerificationResult {
  const {
    eventType,
    deviceId,
    platform,
    clientTimestamp,
    serverReceivedAt,
    location,
    bssid,
    appCheckToken,
    context,
    isOffline,
  } = params;

  const verificationSnapshot: VerificationSnapshot = {
    deviceMatched: false,
    locationMatched: false,
    wifiMatched: null,
    appCheckPassed: null,
  };

  // Step 3: Reject duplicates using idempotencyKey + 2-min window
  const duplicateCheck = isDuplicateEvent(
    context.existingSession.lastEventAt
      ? [context.existingSession.lastEventAt, ...context.recentEventTimestamps]
      : context.recentEventTimestamps,
    new Date(clientTimestamp),
    context.policy.duplicateWindowMinutes,
  );

  if (!duplicateCheck.valid) {
    return {
      state: 'Rejected',
      reasonCode: 'DUPLICATE_EVENT',
      verificationSnapshot,
      sessionUpdates: null,
    };
  }

  // Step 4: Validate event sequence
  const sequenceCheck = isValidEventSequence(context.existingSession.status, eventType);
  if (!sequenceCheck.valid) {
    return {
      state: 'Rejected',
      reasonCode: 'INVALID_SEQUENCE',
      verificationSnapshot,
      sessionUpdates: null,
    };
  }

  // Step 5: Evaluate platform policy
  const policy =
    platform === 'mobile' ? context.policy.mobileVerification : context.policy.webVerification;

  // Device verification
  if (policy.requireDevice) {
    const deviceResult = verifyDeviceMatch(
      deviceId,
      context.employee.currentDevice?.deviceId ?? '',
    );
    verificationSnapshot.deviceMatched = deviceResult.matched;
    if (!deviceResult.matched && eventType !== 'MANUAL_ADJUSTMENT_APPLIED') {
      return {
        state: 'Rejected',
        reasonCode: 'DEVICE_MISMATCH',
        verificationSnapshot,
        sessionUpdates: null,
      };
    }
  } else {
    verificationSnapshot.deviceMatched = true;
  }

  // Location verification
  if (policy.requireLocation) {
    const branchLocation = context.branch.location;
    const locationResult = verifyLocation(
      location,
      true,
      branchLocation,
      context.branch.geofenceRadiusMeters,
    );
    verificationSnapshot.locationMatched = locationResult.matched;
    if (!locationResult.matched) {
      return {
        state: 'Rejected',
        reasonCode: 'OUTSIDE_GEOFENCE',
        verificationSnapshot,
        sessionUpdates: null,
      };
    }
  } else {
    verificationSnapshot.locationMatched = true;
  }

  // Wi-Fi verification (mobile only)
  if (platform === 'mobile' && context.policy.mobileVerification.requireBssid) {
    const allowedBssids = context.wifiNodes
      .filter((n) => n.status === 'active')
      .map((n) => n.bssid);
    const wifiResult = verifyBssid(bssid, allowedBssids);
    verificationSnapshot.wifiMatched = wifiResult.matched;
    if (!wifiResult.matched) {
      return {
        state: 'Rejected',
        reasonCode: 'BSSID_NOT_ALLOWED',
        verificationSnapshot,
        sessionUpdates: null,
      };
    }
  }

  // App Check verification (web only)
  if (platform === 'web' && context.policy.webVerification.requireAppCheck) {
    verificationSnapshot.appCheckPassed = !!appCheckToken;
    if (!appCheckToken) {
      return {
        state: 'Rejected',
        reasonCode: 'POLICY_VIOLATION_OTHER',
        verificationSnapshot,
        sessionUpdates: null,
      };
    }
  }

  // Step 6: Evaluate holiday and shift time envelope
  if (eventType === 'CHECK_IN' || eventType === 'CHECK_OUT') {
    const clientDate = new Date(clientTimestamp).toISOString().split('T')[0];
    // Holiday check would go here - requires holiday list from context
  }

  // Offline age check
  if (isOffline) {
    const offlineCheck = isOfflineEventValid(
      new Date(clientTimestamp),
      new Date(serverReceivedAt),
      context.policy.offlineMaxAgeHours,
    );
    if (!offlineCheck.valid) {
      return {
        state: 'Rejected',
        reasonCode: 'OFFLINE_TOO_OLD',
        verificationSnapshot,
        sessionUpdates: null,
      };
    }
  }

  // Step 7: Write final decision and upsert session summary
  const now = serverReceivedAt;
  const shiftStart = new Date(context.shift.shiftStartAt);
  const shiftEnd = new Date(context.shift.shiftEndAt);
  const eventTime = new Date(clientTimestamp);

  let sessionUpdates = null;

  if (eventType === 'CHECK_IN') {
    sessionUpdates = {
      checkInAt: clientTimestamp,
      checkOutAt: null,
      lastVerifiedPresenceAt: clientTimestamp,
      lateMinutes: calculateLateMinutes(eventTime, shiftStart, context.shift.graceMinutes),
      earlyLeaveMinutes: 0,
      overtimeMinutes: 0,
      workedMinutes: 0,
      finalizationState: 'PendingVerification' as const,
      rejectionReasonCode: null,
    };
  } else if (eventType === 'CHECK_OUT' || eventType === 'AUTO_CHECK_OUT') {
    const checkInAt = context.existingSession.lastEventAt;
    if (checkInAt) {
      const checkInTime = new Date(checkInAt);
      sessionUpdates = {
        checkInAt,
        checkOutAt: clientTimestamp,
        lastVerifiedPresenceAt: clientTimestamp,
        lateMinutes: calculateLateMinutes(checkInTime, shiftStart, context.shift.graceMinutes),
        earlyLeaveMinutes: calculateEarlyLeaveMinutes(eventTime, shiftEnd),
        overtimeMinutes: calculateOvertimeMinutes(eventTime, shiftEnd),
        workedMinutes: calculateWorkedMinutes(checkInTime, eventTime),
        finalizationState: 'Final' as const,
        rejectionReasonCode: null,
      };
    }
  }

  return {
    state: 'Final',
    reasonCode: null,
    verificationSnapshot,
    sessionUpdates,
  };
}
