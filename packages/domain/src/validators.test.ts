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

describe('validators', () => {
  describe('isDuplicateEvent', () => {
    it('returns valid when no existing events', () => {
      const result = isDuplicateEvent(
        [],
        new Date('2026-05-06T09:00:00Z'),
        5,
      );
      expect(result.valid).toBe(true);
      expect(result.reason).toBeNull();
    });

    it('returns valid when event is outside duplicate window', () => {
      const result = isDuplicateEvent(
        [new Date('2026-05-06T09:00:00Z')],
        new Date('2026-05-06T09:10:00Z'),
        5,
      );
      expect(result.valid).toBe(true);
      expect(result.reason).toBeNull();
    });

    it('returns DUPLICATE_EVENT when within window', () => {
      const result = isDuplicateEvent(
        [new Date('2026-05-06T09:00:00Z')],
        new Date('2026-05-06T09:03:00Z'),
        5,
      );
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('DUPLICATE_EVENT');
    });

    it('detects duplicates from multiple existing events', () => {
      const result = isDuplicateEvent(
        [
          new Date('2026-05-06T08:00:00Z'),
          new Date('2026-05-06T09:00:00Z'),
        ],
        new Date('2026-05-06T09:02:00Z'),
        5,
      );
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('DUPLICATE_EVENT');
    });
  });

  describe('isOfflineEventValid', () => {
    it('returns valid when within max age', () => {
      const result = isOfflineEventValid(
        new Date('2026-05-06T09:00:00Z'),
        new Date('2026-05-06T10:00:00Z'),
        24,
      );
      expect(result.valid).toBe(true);
      expect(result.reason).toBeNull();
    });

    it('returns OFFLINE_TOO_OLD when beyond max age', () => {
      const result = isOfflineEventValid(
        new Date('2026-05-05T08:00:00Z'),
        new Date('2026-05-06T10:00:00Z'),
        24,
      );
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('OFFLINE_TOO_OLD');
    });

    it('returns INVALID_SEQUENCE when event is in future', () => {
      const result = isOfflineEventValid(
        new Date('2026-05-06T11:00:00Z'),
        new Date('2026-05-06T10:00:00Z'),
        24,
      );
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('INVALID_SEQUENCE');
    });

    it('returns valid when exactly at max age', () => {
      const result = isOfflineEventValid(
        new Date('2026-05-05T10:00:00Z'),
        new Date('2026-05-06T10:00:00Z'),
        24,
      );
      expect(result.valid).toBe(true);
      expect(result.reason).toBeNull();
    });
  });

  describe('isValidEventSequence', () => {
    it('allows CHECK_IN when no session exists', () => {
      const result = isValidEventSequence('none', 'CHECK_IN');
      expect(result.valid).toBe(true);
      expect(result.reason).toBeNull();
    });

    it('rejects CHECK_OUT when no session exists', () => {
      const result = isValidEventSequence('none', 'CHECK_OUT');
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('INVALID_SEQUENCE');
    });

    it('allows CHECK_OUT when session is open', () => {
      const result = isValidEventSequence('open', 'CHECK_OUT');
      expect(result.valid).toBe(true);
      expect(result.reason).toBeNull();
    });

    it('rejects CHECK_IN when session is open', () => {
      const result = isValidEventSequence('open', 'CHECK_IN');
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('INVALID_SEQUENCE');
    });

    it('allows CHECK_IN when session is closed', () => {
      const result = isValidEventSequence('closed', 'CHECK_IN');
      expect(result.valid).toBe(true);
      expect(result.reason).toBeNull();
    });

    it('rejects CHECK_OUT when session is closed', () => {
      const result = isValidEventSequence('closed', 'CHECK_OUT');
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('INVALID_SEQUENCE');
    });

    it('rejects AUTO_CHECK_OUT when no session exists', () => {
      const result = isValidEventSequence('none', 'AUTO_CHECK_OUT');
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('INVALID_SEQUENCE');
    });
  });

  describe('generateIdempotencyKey', () => {
    it('generates a 32-character hex key', () => {
      const key = generateIdempotencyKey('emp-1', 'CHECK_IN', '2026-05-06T09:00:00Z', 'device-1');
      expect(key).toHaveLength(32);
      expect(/^[0-9a-f]+$/.test(key)).toBe(true);
    });

    it('generates same key for same inputs', () => {
      const key1 = generateIdempotencyKey('emp-1', 'CHECK_IN', '2026-05-06T09:00:00Z', 'device-1');
      const key2 = generateIdempotencyKey('emp-1', 'CHECK_IN', '2026-05-06T09:00:00Z', 'device-1');
      expect(key1).toBe(key2);
    });

    it('generates different keys for different employee IDs', () => {
      const key1 = generateIdempotencyKey('emp-1', 'CHECK_IN', '2026-05-06T09:00:00Z', 'device-1');
      const key2 = generateIdempotencyKey('emp-2', 'CHECK_IN', '2026-05-06T09:00:00Z', 'device-1');
      expect(key1).not.toBe(key2);
    });

    it('generates different keys for different event types', () => {
      const key1 = generateIdempotencyKey('emp-1', 'CHECK_IN', '2026-05-06T09:00:00Z', 'device-1');
      const key2 = generateIdempotencyKey('emp-1', 'CHECK_OUT', '2026-05-06T09:00:00Z', 'device-1');
      expect(key1).not.toBe(key2);
    });
  });

  describe('isValidBssid', () => {
    it('returns true for valid BSSID', () => {
      expect(isValidBssid('AA:BB:CC:DD:EE:FF')).toBe(true);
    });

    it('returns true for lowercase BSSID', () => {
      expect(isValidBssid('aa:bb:cc:dd:ee:ff')).toBe(true);
    });

    it('returns false for invalid format', () => {
      expect(isValidBssid('AABBCCDDEEFF')).toBe(false);
    });

    it('returns false for empty string', () => {
      expect(isValidBssid('')).toBe(false);
    });

    it('returns false for BSSID with wrong segment length', () => {
      expect(isValidBssid('A:BB:CC:DD:EE:FF')).toBe(false);
    });
  });

  describe('isValidEmployeeCode', () => {
    it('returns true for valid code', () => {
      expect(isValidEmployeeCode('EMP-001')).toBe(true);
    });

    it('returns true for alphanumeric code', () => {
      expect(isValidEmployeeCode('employee123')).toBe(true);
    });

    it('returns true for code with underscores', () => {
      expect(isValidEmployeeCode('emp_001')).toBe(true);
    });

    it('returns false for code with spaces', () => {
      expect(isValidEmployeeCode('EMP 001')).toBe(false);
    });

    it('returns false for code longer than 50 chars', () => {
      expect(isValidEmployeeCode('a'.repeat(51))).toBe(false);
    });

    it('returns false for empty string', () => {
      expect(isValidEmployeeCode('')).toBe(false);
    });
  });

  describe('isValidDate', () => {
    it('returns true for valid date string', () => {
      expect(isValidDate('2026-05-06')).toBe(true);
    });

    it('returns false for invalid format', () => {
      expect(isValidDate('05-06-2026')).toBe(false);
    });

    it('returns false for partial date', () => {
      expect(isValidDate('2026-05')).toBe(false);
    });

    it('returns false for empty string', () => {
      expect(isValidDate('')).toBe(false);
    });
  });

  describe('isHoliday', () => {
    it('returns true when date is in holiday list', () => {
      expect(isHoliday('2026-12-25', ['2026-12-25', '2026-01-01'])).toBe(true);
    });

    it('returns false when date is not in holiday list', () => {
      expect(isHoliday('2026-05-06', ['2026-12-25', '2026-01-01'])).toBe(false);
    });

    it('returns false for empty holiday list', () => {
      expect(isHoliday('2026-05-06', [])).toBe(false);
    });
  });
});
