import { describe, it, expect } from 'vitest';
import {
  calculateLateMinutes,
  calculateEarlyLeaveMinutes,
  calculateOvertimeMinutes,
  calculateWorkedMinutes,
  calculateSessionTotals,
  determineSessionStatus,
  determineFinalizationState,
  isAutoCheckoutDue,
} from './calculators';

describe('calculators', () => {
  describe('calculateLateMinutes', () => {
    it('returns 0 when check-in is before shift start', () => {
      const result = calculateLateMinutes(
        new Date('2026-05-06T08:30:00Z'),
        new Date('2026-05-06T09:00:00Z'),
        15,
      );
      expect(result).toBe(0);
    });

    it('returns 0 when check-in is within grace period', () => {
      const result = calculateLateMinutes(
        new Date('2026-05-06T09:10:00Z'),
        new Date('2026-05-06T09:00:00Z'),
        15,
      );
      expect(result).toBe(0);
    });

    it('returns late minutes beyond grace period', () => {
      const result = calculateLateMinutes(
        new Date('2026-05-06T09:30:00Z'),
        new Date('2026-05-06T09:00:00Z'),
        15,
      );
      expect(result).toBe(15);
    });

    it('returns 0 when exactly at shift start', () => {
      const result = calculateLateMinutes(
        new Date('2026-05-06T09:00:00Z'),
        new Date('2026-05-06T09:00:00Z'),
        15,
      );
      expect(result).toBe(0);
    });
  });

  describe('calculateEarlyLeaveMinutes', () => {
    it('returns 0 when checkout is at or after shift end', () => {
      const result = calculateEarlyLeaveMinutes(
        new Date('2026-05-06T17:00:00Z'),
        new Date('2026-05-06T17:00:00Z'),
      );
      expect(result).toBe(0);
    });

    it('returns minutes when leaving early', () => {
      const result = calculateEarlyLeaveMinutes(
        new Date('2026-05-06T16:30:00Z'),
        new Date('2026-05-06T17:00:00Z'),
      );
      expect(result).toBe(30);
    });

    it('returns 0 when staying past shift end', () => {
      const result = calculateEarlyLeaveMinutes(
        new Date('2026-05-06T17:30:00Z'),
        new Date('2026-05-06T17:00:00Z'),
      );
      expect(result).toBe(0);
    });
  });

  describe('calculateOvertimeMinutes', () => {
    it('returns 0 when checkout is before shift end', () => {
      const result = calculateOvertimeMinutes(
        new Date('2026-05-06T16:30:00Z'),
        new Date('2026-05-06T17:00:00Z'),
      );
      expect(result).toBe(0);
    });

    it('returns overtime minutes after shift end', () => {
      const result = calculateOvertimeMinutes(
        new Date('2026-05-06T17:45:00Z'),
        new Date('2026-05-06T17:00:00Z'),
      );
      expect(result).toBe(45);
    });

    it('returns 0 when exactly at shift end', () => {
      const result = calculateOvertimeMinutes(
        new Date('2026-05-06T17:00:00Z'),
        new Date('2026-05-06T17:00:00Z'),
      );
      expect(result).toBe(0);
    });
  });

  describe('calculateWorkedMinutes', () => {
    it('calculates worked minutes between check-in and check-out', () => {
      const result = calculateWorkedMinutes(
        new Date('2026-05-06T09:00:00Z'),
        new Date('2026-05-06T17:00:00Z'),
      );
      expect(result).toBe(480);
    });

    it('returns 0 when check-out is before check-in', () => {
      const result = calculateWorkedMinutes(
        new Date('2026-05-06T17:00:00Z'),
        new Date('2026-05-06T09:00:00Z'),
      );
      expect(result).toBe(0);
    });

    it('returns 0 when timestamps are equal', () => {
      const result = calculateWorkedMinutes(
        new Date('2026-05-06T09:00:00Z'),
        new Date('2026-05-06T09:00:00Z'),
      );
      expect(result).toBe(0);
    });
  });

  describe('calculateSessionTotals', () => {
    it('calculates all totals correctly', () => {
      const result = calculateSessionTotals({
        checkInAt: new Date('2026-05-06T09:20:00Z'),
        checkOutAt: new Date('2026-05-06T17:30:00Z'),
        shiftStartAt: new Date('2026-05-06T09:00:00Z'),
        shiftEndAt: new Date('2026-05-06T17:00:00Z'),
        graceMinutes: 15,
      });

      expect(result.lateMinutes).toBe(5);
      expect(result.earlyLeaveMinutes).toBe(0);
      expect(result.overtimeMinutes).toBe(30);
      expect(result.workedMinutes).toBe(490);
    });

    it('handles on-time attendance', () => {
      const result = calculateSessionTotals({
        checkInAt: new Date('2026-05-06T09:00:00Z'),
        checkOutAt: new Date('2026-05-06T17:00:00Z'),
        shiftStartAt: new Date('2026-05-06T09:00:00Z'),
        shiftEndAt: new Date('2026-05-06T17:00:00Z'),
        graceMinutes: 15,
      });

      expect(result.lateMinutes).toBe(0);
      expect(result.earlyLeaveMinutes).toBe(0);
      expect(result.overtimeMinutes).toBe(0);
      expect(result.workedMinutes).toBe(480);
    });
  });

  describe('determineSessionStatus', () => {
    it('returns open when checked in but not out', () => {
      expect(determineSessionStatus(new Date(), null)).toBe('open');
    });

    it('returns closed when both check-in and check-out exist', () => {
      expect(determineSessionStatus(new Date(), new Date())).toBe('closed');
    });

    it('returns closed when neither exists', () => {
      expect(determineSessionStatus(null, null)).toBe('closed');
    });
  });

  describe('determineFinalizationState', () => {
    it('returns Rejected when wasRejected is true', () => {
      expect(determineFinalizationState('closed', true, false)).toBe('Rejected');
    });

    it('returns Adjusted when hasAdjustment is true', () => {
      expect(determineFinalizationState('closed', false, true)).toBe('Adjusted');
    });

    it('returns Final when closed and no rejection or adjustment', () => {
      expect(determineFinalizationState('closed', false, false)).toBe('Final');
    });

    it('returns PendingVerification when not closed', () => {
      expect(determineFinalizationState('open', false, false)).toBe('PendingVerification');
    });
  });

  describe('isAutoCheckoutDue', () => {
    it('returns true when time exceeds threshold', () => {
      const lastEvent = new Date('2026-05-06T09:00:00Z');
      const now = new Date('2026-05-06T10:01:00Z');
      expect(isAutoCheckoutDue(lastEvent, now, 60)).toBe(true);
    });

    it('returns false when time is below threshold', () => {
      const lastEvent = new Date('2026-05-06T09:00:00Z');
      const now = new Date('2026-05-06T09:59:00Z');
      expect(isAutoCheckoutDue(lastEvent, now, 60)).toBe(false);
    });

    it('returns true when exactly at threshold', () => {
      const lastEvent = new Date('2026-05-06T09:00:00Z');
      const now = new Date('2026-05-06T10:00:00Z');
      expect(isAutoCheckoutDue(lastEvent, now, 60)).toBe(true);
    });
  });
});
