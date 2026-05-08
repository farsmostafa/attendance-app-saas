import { describe, it, expect } from 'vitest';
import {
  validateTenantSlug,
  isValidEmail,
  isPasswordStrong,
  generateTenantId,
  generateDeviceId,
  canManageRole,
  isEmailUnique,
  rateLimitCheck,
  type SlugValidationResult,
} from './auth-helpers';
import type { Role } from '@attendance/contracts';

describe('Auth Helpers', () => {
  describe('validateTenantSlug', () => {
    it('should validate correct slug', () => {
      const result: SlugValidationResult = validateTenantSlug('my-company');
      expect(result.isValid).toBe(true);
    });

    it('should reject too short slug', () => {
      const result = validateTenantSlug('a');
      expect(result.isValid).toBe(false);
    });

    it('should reject too long slug', () => {
      const result = validateTenantSlug('a'.repeat(31));
      expect(result.isValid).toBe(false);
    });

    it('should reject slug with invalid characters', () => {
      expect(validateTenantSlug('my company').isValid).toBe(false);
      expect(validateTenantSlug('my_company').isValid).toBe(false);
      expect(validateTenantSlug('My-Company').isValid).toBe(false);
    });

    it('should allow hyphenated slugs', () => {
      expect(validateTenantSlug('my-company-name').isValid).toBe(true);
    });
  });

  describe('isValidEmail', () => {
    it('should validate correct email', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
    });

    it('should reject invalid email', () => {
      expect(isValidEmail('invalid')).toBe(false);
      expect(isValidEmail('test@')).toBe(false);
      expect(isValidEmail('@example.com')).toBe(false);
    });
  });

  describe('isPasswordStrong', () => {
    it('should validate strong password', () => {
      const result = isPasswordStrong('StrongPass123');
      expect(result.valid).toBe(true);
      expect(result.reasons).toHaveLength(0);
    });

    it('should reject short password', () => {
      const result = isPasswordStrong('short');
      expect(result.valid).toBe(false);
      expect(result.reasons).toContain('Password must be at least 8 characters');
    });

    it('should require uppercase', () => {
      const result = isPasswordStrong('lowercase123');
      expect(result.valid).toBe(false);
      expect(result.reasons).toContain('Password must contain at least one uppercase letter');
    });

    it('should require lowercase', () => {
      const result = isPasswordStrong('UPPERCASE123');
      expect(result.valid).toBe(false);
      expect(result.reasons).toContain('Password must contain at least one lowercase letter');
    });

    it('should require number', () => {
      const result = isPasswordStrong('NoNumbers');
      expect(result.valid).toBe(false);
      expect(result.reasons).toContain('Password must contain at least one number');
    });
  });

  describe('generateTenantId', () => {
    it('should generate unique IDs', () => {
      const id1 = generateTenantId();
      const id2 = generateTenantId();
      expect(id1).not.toBe(id2);
      expect(id1).toMatch(/^tenant-\d+-[a-z0-9]+$/);
    });
  });

  describe('generateDeviceId', () => {
    it('should generate platform-prefixed IDs', () => {
      const android = generateDeviceId('android');
      const ios = generateDeviceId('ios');
      const web = generateDeviceId('web');

      expect(android).toMatch(/^android-/);
      expect(ios).toMatch(/^ios-/);
      expect(web).toMatch(/^web-/);
    });
  });

  describe('canManageRole', () => {
    it('should allow Owner to manage Manager', () => {
      expect(canManageRole('Owner' as Role, 'Manager' as Role)).toBe(true);
    });

    it('should deny Employee managing anyone', () => {
      expect(canManageRole('Employee' as Role, 'Employee' as Role)).toBe(false);
    });

    it('should allow Manager to manage Employee', () => {
      expect(canManageRole('Manager' as Role, 'Employee' as Role)).toBe(true);
    });

    it('should deny Manager managing Owner', () => {
      expect(canManageRole('Manager' as Role, 'Owner' as Role)).toBe(false);
    });
  });

  describe('isEmailUnique', () => {
    it('should return true for unique email', () => {
      expect(isEmailUnique('new@example.com', ['existing@example.com'])).toBe(true);
    });

    it('should return false for duplicate email', () => {
      expect(isEmailUnique('existing@example.com', ['existing@example.com'])).toBe(false);
    });

    it('should be case-insensitive', () => {
      expect(isEmailUnique('EXISTING@EXAMPLE.COM', ['existing@example.com'])).toBe(false);
    });
  });

  describe('rateLimitCheck', () => {
    it('should allow first attempt', () => {
      const result = rateLimitCheck(0, 5, new Date(), 15);
      expect(result.allowed).toBe(true);
      expect(result.remainingAttempts).toBe(4);
    });

    it('should block after max attempts', () => {
      const now = new Date();
      const result = rateLimitCheck(5, 5, now, 15);
      expect(result.allowed).toBe(false);
      expect(result.retryAfterSeconds).toBeGreaterThan(0);
    });

    it('should reset after window expires', () => {
      const now = new Date();
      const windowStart = new Date(now.getTime() - 20 * 60 * 1000); // 20 min ago
      const result = rateLimitCheck(5, 5, windowStart, 15);
      expect(result.allowed).toBe(true);
    });
  });
});
