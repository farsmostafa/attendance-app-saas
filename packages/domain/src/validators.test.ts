import { describe, it, expect } from 'vitest';
import {
  isDuplicateEvent,
  isOfflineEventValid,
  isValidEventSequence,
  generateIdempotencyKey,
  isValidBssid,
  isValidEmployeeCode,
  isValidDate,
  isHoliday,
} from './validators';
import type { ValidationResult } from './validators';

describe('Domain Validators', () => {
  describe('isDuplicateEvent', () => {
    it('should detect duplicate within window', () => {
      const existing = [new Date('2026-05-08T08:00:00Z')];
      const newEvent = new Date('2026-05-08T08:01:00Z');
      const result = isDuplicateEvent(existing, newEvent, 2);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('DUPLICATE_EVENT');
    });

    it('should allow event outside window', () => {
      const existing = [new Date('2026-05-08T08:00:00Z')];
      const newEvent = new Date('2026-05-08T08:03:00Z');
      const result = isDuplicateEvent(existing, newEvent, 2);
      expect(result.valid).toBe(true);
    });

    it('should handle empty existing timestamps', () => {
      const result = isDuplicateEvent([], new Date(), 2);
      expect(result.valid).toBe(true);
    });
  });

  describe('isOfflineEventValid', () => {
    it('should reject event older than max age', () => {
      const eventTime = '2026-05-06T08:00:00Z'; // 48+ hours ago
      const serverTime = '2026-05-08T08:00:00Z';
      const result = isOfflineEventValid(eventTime, serverTime, 24);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('OFFLINE_TOO_OLD');
    });

    it('should allow event within max age', () => {
      const eventTime = new Date('2026-05-08T06:00:00Z');
      const serverTime = new Date('2026-05-08T08:00:00Z');
      const result = isOfflineEventValid(eventTime, serverTime, 24);
      expect(result.valid).toBe(true);
    });

    it('should reject event in the future', () => {
      const eventTime = new Date('2026-05-09T08:00:00Z'); // Future
      const serverTime = new Date('2026-05-08T08:00:00Z');
      const result = isOfflineEventValid(eventTime, serverTime, 24);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('INVALID_SEQUENCE');
    });
  });

  describe('isValidEventSequence', () => {
    it('should reject CHECK_OUT without prior CHECK_IN', () => {
      const result = isValidEventSequence('none', 'CHECK_OUT');
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('INVALID_SEQUENCE');
    });

    it('should allow CHECK_IN when no session exists', () => {
      const result = isValidEventSequence('none', 'CHECK_IN');
      expect(result.valid).toBe(true);
    });

    it('should allow CHECK_OUT when session is open', () => {
      const result = isValidEventSequence('open', 'CHECK_OUT');
      expect(result.valid).toBe(true);
    });

    it('should reject CHECK_IN when session is open', () => {
      const result = isValidEventSequence('open', 'CHECK_IN');
      expect(result.valid).toBe(false);
    });

    it('should allow CHECK_IN when session is closed', () => {
      const result = isValidEventSequence('closed', 'CHECK_IN');
      expect(result.valid).toBe(true);
    });

    it('should reject CHECK_OUT when session is closed', () => {
      const result = isValidEventSequence('closed', 'CHECK_OUT');
      expect(result.valid).toBe(false);
    });

    it('should allow AUTO_CHECK_OUT when session is open', () => {
      const result = isValidEventSequence('open', 'AUTO_CHECK_OUT');
      expect(result.valid).toBe(true);
    });

    it('should allow MANUAL_ADJUSTMENT_APPLIED when session is closed', () => {
      const result = isValidEventSequence('closed', 'MANUAL_ADJUSTMENT_APPLIED');
      expect(result.valid).toBe(true);
    });
  });

  describe('generateIdempotencyKey', () => {
    it('should generate consistent key for same inputs', () => {
      const key1 = generateIdempotencyKey('emp1', 'CHECK_IN', '2026-05-08T08:00:00Z', 'device1');
      const key2 = generateIdempotencyKey('emp1', 'CHECK_IN', '2026-05-08T08:00:00Z', 'device1');
      expect(key1).toBe(key2);
      expect(key1.length).toBe(32);
    });

    it('should generate different keys for different inputs', () => {
      const key1 = generateIdempotencyKey('emp1', 'CHECK_IN', '2026-05-08T08:00:00Z', 'device1');
      const key2 = generateIdempotencyKey('emp1', 'CHECK_IN', '2026-05-08T08:01:00Z', 'device1');
      expect(key1).not.toBe(key2);
    });
  });

  describe('isValidBssid', () => {
    it('should validate correct BSSID format', () => {
      expect(isValidBssid('AA:BB:CC:DD:EE:FF')).toBe(true);
      expect(isValidBssid('00:11:22:33:44:55')).toBe(true);
    });

    it('should reject invalid BSSID format', () => {
      expect(isValidBssid('invalid')).toBe(false);
      expect(isValidBssid('AA:BB:CC:DD:EE')).toBe(false); // Too short
      expect(isValidBssid('AA:BB:CC:DD:EE:FF:GG')).toBe(false); // Invalid hex
    });
  });

  describe('isValidEmployeeCode', () => {
    it('should validate correct employee code', () => {
      expect(isValidEmployeeCode('EMP001')).toBe(true);
      expect(isValidEmployeeCode('employee-123')).toBe(true);
    });

    it('should reject invalid employee code', () => {
      expect(isValidEmployeeCode('')).toBe(false);
      expect(isValidEmployeeCode('employee@123')).toBe(false); // Invalid char
    });
  });

  describe('isValidDate', () => {
    it('should validate correct date format', () => {
      expect(isValidDate('2026-05-08')).toBe(true);
      expect(isValidDate('2026-12-31')).toBe(true);
    });

    it('should reject invalid date format', () => {
      expect(isValidDate('2026/05/08')).toBe(false);
      expect(isValidDate('05-08-2026')).toBe(false);
      expect(isValidDate('invalid')).toBe(false);
    });
  });

  describe('isHoliday', () => {
    it('should detect holiday', () => {
      const holidays = ['2026-05-08', '2026-12-25'];
      expect(isHoliday('2026-05-08', holidays)).toBe(true);
      expect(isHoliday('2026-12-25', holidays)).toBe(true);
    });

    it('should return false for non-holiday', () => {
      const holidays = ['2026-05-08'];
      expect(isHoliday('2026-05-09', holidays)).toBe(false);
    });

    it('should handle empty holiday list', () => {
      expect(isHoliday('2026-05-08', [])).toBe(false);
    });
  });
});
