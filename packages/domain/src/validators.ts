import { createHash } from 'crypto';

export interface ValidationResult {
  valid: boolean;
  reason: string | null;
}

export function isDuplicateEvent(
  existingEventTimestamps: (Date | string)[],
  newEventTimestamp: Date | string,
  duplicateWindowMinutes: number,
): ValidationResult {
  const windowMs = duplicateWindowMinutes * 60 * 1000;
  const newTime =
    typeof newEventTimestamp === 'string'
      ? new Date(newEventTimestamp).getTime()
      : newEventTimestamp.getTime();

  for (const existing of existingEventTimestamps) {
    const existingTime =
      typeof existing === 'string' ? new Date(existing).getTime() : existing.getTime();
    const diff = Math.abs(newTime - existingTime);
    if (diff < windowMs) {
      return { valid: false, reason: 'DUPLICATE_EVENT' };
    }
  }

  return { valid: true, reason: null };
}

export function isOfflineEventValid(
  eventTimestamp: Date | string,
  serverTimestamp: Date | string,
  maxAgeHours: number,
): ValidationResult {
  const eventTime =
    typeof eventTimestamp === 'string'
      ? new Date(eventTimestamp).getTime()
      : eventTimestamp.getTime();
  const serverTime =
    typeof serverTimestamp === 'string'
      ? new Date(serverTimestamp).getTime()
      : serverTimestamp.getTime();
  const diffMs = serverTime - eventTime;
  const diffHours = diffMs / (1000 * 60 * 60);

  if (diffHours > maxAgeHours) {
    return { valid: false, reason: 'OFFLINE_TOO_OLD' };
  }

  if (diffMs < 0) {
    return { valid: false, reason: 'INVALID_SEQUENCE' };
  }

  return { valid: true, reason: null };
}

export function isValidEventSequence(
  currentStatus: 'none' | 'open' | 'closed',
  eventType: 'CHECK_IN' | 'CHECK_OUT' | 'AUTO_CHECK_OUT' | 'MANUAL_ADJUSTMENT_APPLIED',
): ValidationResult {
  if (currentStatus === 'none' && eventType !== 'CHECK_IN') {
    return { valid: false, reason: 'INVALID_SEQUENCE' };
  }

  if (currentStatus === 'open' && eventType !== 'CHECK_OUT' && eventType !== 'AUTO_CHECK_OUT') {
    return { valid: false, reason: 'INVALID_SEQUENCE' };
  }

  if (
    currentStatus === 'closed' &&
    eventType !== 'CHECK_IN' &&
    eventType !== 'MANUAL_ADJUSTMENT_APPLIED'
  ) {
    return { valid: false, reason: 'INVALID_SEQUENCE' };
  }

  return { valid: true, reason: null };
}

export function generateIdempotencyKey(
  employeeId: string,
  eventType: string,
  timestamp: string,
  deviceId: string,
): string {
  const raw = `${employeeId}:${eventType}:${timestamp}:${deviceId}`;
  return createHash('sha256').update(raw).digest('hex').slice(0, 32);
}

export function isValidBssid(bssid: string): boolean {
  return /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test(bssid);
}

export function isValidEmployeeCode(code: string): boolean {
  return /^[A-Za-z0-9-_]{1,50}$/.test(code);
}

export function isValidDate(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

export function isHoliday(dateStr: string, holidayDates: string[]): boolean {
  return holidayDates.includes(dateStr);
}
