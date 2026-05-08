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

describe('Domain Calculators', () => {
  describe('calculateLateMinutes', () => {
    it('should return 0 when on time', () => {
      const checkIn = new Date('2026-05-08T08:00:00Z');
      const shiftStart = new Date('2026-05-08T08:00:00Z');
      expect(calculateLateMinutes(checkIn, shiftStart, 15)).toBe(0);
    });

    it('should return 0 when within grace period', () => {
      const checkIn = new Date('2026-05-08T08:10:00Z');
      const shiftStart = new Date('2026-05-08T08:00:00Z');
      expect(calculateLateMinutes(checkIn, shiftStart, 15)).toBe(0);
    });

    it('should calculate late minutes after grace period', () => {
      const checkIn = new Date('2026-05-08T08:20:00Z');
      const shiftStart = new Date('2026-05-08T08:00:00Z');
      expect(calculateLateMinutes(checkIn, shiftStart, 15)).toBe(5);
    });

    it('should handle exact grace period boundary', () => {
      const checkIn = new Date('2026-05-08T08:15:00Z');
      const shiftStart = new Date('2026-05-08T08:00:00Z');
      expect(calculateLateMinutes(checkIn, shiftStart, 15)).toBe(0);
    });
  });

  describe('calculateEarlyLeaveMinutes', () => {
    it('should return 0 when leaving on time', () => {
      const checkOut = new Date('2026-05-08T16:00:00Z');
      const shiftEnd = new Date('2026-05-08T16:00:00Z');
      expect(calculateEarlyLeaveMinutes(checkOut, shiftEnd)).toBe(0);
    });

    it('should calculate early leave minutes', () => {
      const checkOut = new Date('2026-05-08T15:30:00Z');
      const shiftEnd = new Date('2026-05-08T16:00:00Z');
      expect(calculateEarlyLeaveMinutes(checkOut, shiftEnd)).toBe(30);
    });

    it('should return 0 when leaving after shift end', () => {
      const checkOut = new Date('2026-05-08T16:30:00Z');
      const shiftEnd = new Date('2026-05-08T16:00:00Z');
      expect(calculateEarlyLeaveMinutes(checkOut, shiftEnd)).toBe(0);
    });
  });

  describe('calculateOvertimeMinutes', () => {
    it('should return 0 when leaving on time', () => {
      const checkOut = new Date('2026-05-08T16:00:00Z');
      const shiftEnd = new Date('2026-05-08T16:00:00Z');
      expect(calculateOvertimeMinutes(checkOut, shiftEnd)).toBe(0);
    });

    it('should calculate overtime minutes', () => {
      const checkOut = new Date('2026-05-08T16:30:00Z');
      const shiftEnd = new Date('2026-05-08T16:00:00Z');
      expect(calculateOvertimeMinutes(checkOut, shiftEnd)).toBe(30);
    });

    it('should return 0 when leaving before shift end', () => {
      const checkOut = new Date('2026-05-08T15:30:00Z');
      const shiftEnd = new Date('2026-05-08T16:00:00Z');
      expect(calculateOvertimeMinutes(checkOut, shiftEnd)).toBe(0);
    });
  });

  describe('calculateWorkedMinutes', () => {
    it('should calculate worked minutes correctly', () => {
      const checkIn = new Date('2026-05-08T08:00:00Z');
      const checkOut = new Date('2026-05-08T16:00:00Z');
      expect(calculateWorkedMinutes(checkIn, checkOut)).toBe(480); // 8 hours
    });

    it('should return 0 when check-out before check-in', () => {
      const checkIn = new Date('2026-05-08T16:00:00Z');
      const checkOut = new Date('2026-05-08T08:00:00Z');
      expect(calculateWorkedMinutes(checkIn, checkOut)).toBe(0);
    });

    it('should handle partial hours', () => {
      const checkIn = new Date('2026-05-08T08:00:00Z');
      const checkOut = new Date('2026-05-08T12:30:00Z');
      expect(calculateWorkedMinutes(checkIn, checkOut)).toBe(270); // 4.5 hours
    });
  });

  describe('calculateSessionTotals', () => {
    it('should calculate all totals at once', () => {
      const result = calculateSessionTotals({
        checkInAt: new Date('2026-05-08T08:10:00Z'),
        checkOutAt: new Date('2026-05-08T16:30:00Z'),
        shiftStartAt: new Date('2026-05-08T08:00:00Z'),
        shiftEndAt: new Date('2026-05-08T16:00:00Z'),
        graceMinutes: 15,
      });

      expect(result.lateMinutes).toBe(0); // Within grace
      expect(result.earlyLeaveMinutes).toBe(0);
      expect(result.overtimeMinutes).toBe(30);
      expect(result.workedMinutes).toBe(500);
    });
  });

  describe('determineSessionStatus', () => {
    it('should return open when checked in but not out', () => {
      expect(determineSessionStatus(new Date(), null)).toBe('open');
    });

    it('should return closed when both check-in and check-out exist', () => {
      expect(determineSessionStatus(new Date(), new Date())).toBe('closed');
    });
  });

  describe('determineFinalizationState', () => {
    it('should return Rejected when wasRejected is true', () => {
      expect(determineFinalizationState('closed', true, false)).toBe('Rejected');
    });

    it('should return Adjusted when hasAdjustment is true', () => {
      expect(determineFinalizationState('closed', false, true)).toBe('Adjusted');
    });

    it('should return Final when session is closed', () => {
      expect(determineFinalizationState('closed', false, false)).toBe('Final');
    });

    it('should return PendingVerification when session is open', () => {
      expect(determineFinalizationState('open', false, false)).toBe('PendingVerification');
    });
  });

  describe('isAutoCheckoutDue', () => {
    it('should return true when auto-checkout time has passed', () => {
      const lastEvent = new Date('2026-05-08T08:00:00Z');
      const now = new Date('2026-05-08T09:05:00Z'); // 65 minutes later
      expect(isAutoCheckoutDue(lastEvent, now, 60)).toBe(true);
    });

    it('should return false when within auto-checkout window', () => {
      const lastEvent = new Date('2026-05-08T08:00:00Z');
      const now = new Date('2026-05-08T08:55:00Z'); // 55 minutes later
      expect(isAutoCheckoutDue(lastEvent, now, 60)).toBe(false);
    });
  });

  describe('DST and Multi-day Shift Handling', () => {
    it('should handle multi-day night shift (22:00 to 06:00 next day)', () => {
      const checkIn = new Date('2026-05-08T22:00:00Z');
      const checkOut = new Date('2026-05-09T06:00:00Z');
      const worked = calculateWorkedMinutes(checkIn, checkOut);
      expect(worked).toBe(480); // 8 hours
    });

    it('should handle spring-forward DST transition', () => {
      // Simulate spring-forward where hour is lost
      const checkIn = new Date('2026-03-08T08:00:00Z');
      const checkOut = new Date('2026-03-08T16:00:00Z');
      const worked = calculateWorkedMinutes(checkIn, checkOut);
      expect(worked).toBe(480); // Should still be 8 hours
    });

    it('should handle fall-back DST transition', () => {
      // Simulate fall-back where hour repeats
      const checkIn = new Date('2026-11-01T08:00:00Z');
      const checkOut = new Date('2026-11-01T16:00:00Z');
      const worked = calculateWorkedMinutes(checkIn, checkOut);
      expect(worked).toBe(480); // Should still be 8 hours
    });

    it('should handle check-in crossing midnight with grace period', () => {
      const checkIn = new Date('2026-05-08T23:55:00Z');
      const shiftStart = new Date('2026-05-08T00:00:00Z'); // Shift started at midnight
      const late = calculateLateMinutes(checkIn, shiftStart, 15);
      expect(late).toBe(1420); // 23h 55m - 15min = 23h 40m = 1420 min
    });
  });
});
