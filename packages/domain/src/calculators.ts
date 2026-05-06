import type { AttendanceSessionStatus, FinalizationState } from '@attendance/contracts';

export interface TimeCalculationResult {
  lateMinutes: number;
  earlyLeaveMinutes: number;
  overtimeMinutes: number;
  workedMinutes: number;
}

export function calculateLateMinutes(
  checkInAt: Date,
  shiftStartAt: Date,
  graceMinutes: number,
): number {
  const diffMs = checkInAt.getTime() - shiftStartAt.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes <= graceMinutes) {
    return 0;
  }

  return diffMinutes - graceMinutes;
}

export function calculateEarlyLeaveMinutes(
  checkOutAt: Date,
  shiftEndAt: Date,
): number {
  const diffMs = shiftEndAt.getTime() - checkOutAt.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  return Math.max(0, diffMinutes);
}

export function calculateOvertimeMinutes(
  checkOutAt: Date,
  shiftEndAt: Date,
): number {
  const diffMs = checkOutAt.getTime() - shiftEndAt.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  return Math.max(0, diffMinutes);
}

export function calculateWorkedMinutes(
  checkInAt: Date,
  checkOutAt: Date,
): number {
  const diffMs = checkOutAt.getTime() - checkInAt.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  return Math.max(0, diffMinutes);
}

export function calculateSessionTotals(params: {
  checkInAt: Date;
  checkOutAt: Date;
  shiftStartAt: Date;
  shiftEndAt: Date;
  graceMinutes: number;
}): TimeCalculationResult {
  return {
    lateMinutes: calculateLateMinutes(params.checkInAt, params.shiftStartAt, params.graceMinutes),
    earlyLeaveMinutes: calculateEarlyLeaveMinutes(params.checkOutAt, params.shiftEndAt),
    overtimeMinutes: calculateOvertimeMinutes(params.checkOutAt, params.shiftEndAt),
    workedMinutes: calculateWorkedMinutes(params.checkInAt, params.checkOutAt),
  };
}

export function determineSessionStatus(
  checkInAt: Date | null,
  checkOutAt: Date | null,
): AttendanceSessionStatus {
  if (checkInAt && !checkOutAt) {
    return 'open';
  }
  return 'closed';
}

export function determineFinalizationState(
  status: AttendanceSessionStatus,
  wasRejected: boolean,
  hasAdjustment: boolean,
): FinalizationState {
  if (wasRejected) {
    return 'Rejected';
  }
  if (hasAdjustment) {
    return 'Adjusted';
  }
  if (status === 'closed') {
    return 'Final';
  }
  return 'PendingVerification';
}

export function isAutoCheckoutDue(
  lastEventAt: Date,
  now: Date,
  autoCheckoutAfterMinutes: number,
): boolean {
  const diffMs = now.getTime() - lastEventAt.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  return diffMinutes >= autoCheckoutAfterMinutes;
}
