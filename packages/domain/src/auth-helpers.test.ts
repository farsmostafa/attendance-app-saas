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
} from './auth-helpers';

describe('auth-helpers', () => {
  describe('validateTenantSlug', () => {
    it('returns valid for correct slug', () => {
      const result = validateTenantSlug('acme-corp');
      expect(result.isValid).toBe(true);
      expect(result.reason).toBeNull();
    });

    it('rejects slug with uppercase', () => {
      const result = validateTenantSlug('Acme-Corp');
      expect(result.isValid).toBe(false);
    });

    it('rejects slug with underscores', () => {
      const result = validateTenantSlug('acme_corp');
      expect(result.isValid).toBe(false);
    });

    it('rejects slug too short', () => {
      const result = validateTenantSlug('a');
      expect(result.isValid).toBe(false);
    });

    it('rejects slug too long', () => {
      const result = validateTenantSlug('a'.repeat(31));
      expect(result.isValid).toBe(false);
    });

    it('rejects empty slug', () => {
      const result = validateTenantSlug('');
      expect(result.isValid).toBe(false);
    });

    it('accepts slug with numbers', () => {
      const result = validateTenantSlug('acme-corp-123');
      expect(result.isValid).toBe(true);
    });

    it('accepts single word slug', () => {
      const result = validateTenantSlug('acme');
      expect(result.isValid).toBe(true);
    });
  });

  describe('isValidEmail', () => {
    it('returns true for valid email', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
    });

    it('returns false for invalid email', () => {
      expect(isValidEmail('not-an-email')).toBe(false);
    });

    it('returns false for email without domain', () => {
      expect(isValidEmail('test@')).toBe(false);
    });

    it('returns false for empty string', () => {
      expect(isValidEmail('')).toBe(false);
    });
  });

  describe('isPasswordStrong', () => {
    it('returns valid for strong password', () => {
      const result = isPasswordStrong('SecurePass1');
      expect(result.valid).toBe(true);
      expect(result.reasons).toEqual([]);
    });

    it('rejects password too short', () => {
      const result = isPasswordStrong('Ab1');
      expect(result.valid).toBe(false);
      expect(result.reasons).toContain('Password must be at least 8 characters');
    });

    it('rejects password without uppercase', () => {
      const result = isPasswordStrong('securepass1');
      expect(result.valid).toBe(false);
      expect(result.reasons).toContain('Password must contain at least one uppercase letter');
    });

    it('rejects password without lowercase', () => {
      const result = isPasswordStrong('SECUREPASS1');
      expect(result.valid).toBe(false);
      expect(result.reasons).toContain('Password must contain at least one lowercase letter');
    });

    it('rejects password without number', () => {
      const result = isPasswordStrong('SecurePassword');
      expect(result.valid).toBe(false);
      expect(result.reasons).toContain('Password must contain at least one number');
    });

    it('returns multiple reasons for weak password', () => {
      const result = isPasswordStrong('abc');
      expect(result.valid).toBe(false);
      expect(result.reasons.length).toBeGreaterThan(1);
    });
  });

  describe('generateTenantId', () => {
    it('generates a tenant ID with prefix', () => {
      const id = generateTenantId();
      expect(id.startsWith('tenant-')).toBe(true);
    });

    it('generates unique IDs', () => {
      const id1 = generateTenantId();
      const id2 = generateTenantId();
      expect(id1).not.toBe(id2);
    });
  });

  describe('generateDeviceId', () => {
    it('generates web device ID', () => {
      const id = generateDeviceId('web');
      expect(id.startsWith('web-')).toBe(true);
    });

    it('generates android device ID', () => {
      const id = generateDeviceId('android');
      expect(id.startsWith('android-')).toBe(true);
    });

    it('generates ios device ID', () => {
      const id = generateDeviceId('ios');
      expect(id.startsWith('ios-')).toBe(true);
    });

    it('generates unique IDs', () => {
      const id1 = generateDeviceId('web');
      const id2 = generateDeviceId('web');
      expect(id1).not.toBe(id2);
    });
  });

  describe('canManageRole', () => {
    it('returns true when manager role is higher', () => {
      expect(canManageRole('Owner', 'Manager')).toBe(true);
      expect(canManageRole('Manager', 'Employee')).toBe(true);
      expect(canManageRole('SuperAdmin', 'Owner')).toBe(true);
    });

    it('returns false when manager role is equal', () => {
      expect(canManageRole('Owner', 'Owner')).toBe(false);
      expect(canManageRole('Manager', 'Manager')).toBe(false);
    });

    it('returns false when manager role is lower', () => {
      expect(canManageRole('Employee', 'Manager')).toBe(false);
      expect(canManageRole('HR', 'Owner')).toBe(false);
    });

    it('HR cannot manage Manager', () => {
      expect(canManageRole('HR', 'Manager')).toBe(false);
    });

    it('Owner can manage HR', () => {
      expect(canManageRole('Owner', 'HR')).toBe(true);
    });
  });

  describe('isEmailUnique', () => {
    it('returns true for unique email', () => {
      expect(isEmailUnique('test@example.com', ['other@example.com'])).toBe(true);
    });

    it('returns false for duplicate email', () => {
      expect(isEmailUnique('test@example.com', ['test@example.com'])).toBe(false);
    });

    it('is case-insensitive', () => {
      expect(isEmailUnique('TEST@EXAMPLE.COM', ['test@example.com'])).toBe(false);
    });

    it('returns true for empty existing list', () => {
      expect(isEmailUnique('test@example.com', [])).toBe(true);
    });

    it('trims whitespace', () => {
      expect(isEmailUnique(' test@example.com ', ['test@example.com'])).toBe(false);
    });
  });

  describe('rateLimitCheck', () => {
    it('allows when under limit', () => {
      const now = new Date();
      const result = rateLimitCheck(2, 5, now, 60);
      expect(result.allowed).toBe(true);
      expect(result.remainingAttempts).toBe(2);
      expect(result.retryAfterSeconds).toBeNull();
    });

    it('blocks when over limit', () => {
      const now = new Date();
      const result = rateLimitCheck(5, 5, now, 60);
      expect(result.allowed).toBe(false);
      expect(result.remainingAttempts).toBe(0);
      expect(result.retryAfterSeconds).toBeGreaterThan(0);
    });

    it('resets after window expires', () => {
      const past = new Date(Date.now() - 120 * 60 * 1000);
      const result = rateLimitCheck(10, 5, past, 60);
      expect(result.allowed).toBe(true);
      expect(result.remainingAttempts).toBe(4);
    });

    it('allows exactly at limit boundary', () => {
      const now = new Date();
      const result = rateLimitCheck(4, 5, now, 60);
      expect(result.allowed).toBe(true);
      expect(result.remainingAttempts).toBe(0);
    });
  });
});
