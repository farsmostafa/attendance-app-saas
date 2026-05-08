import { describe, it, expect, beforeEach } from 'vitest';

describe('auth-contracts', () => {
  describe('AuthContextSchema', () => {
    it('validates a complete auth context', () => {
      const validContext = {
        uid: 'user-123',
        email: 'test@example.com',
        tenantId: 'tenant-abc',
        role: 'Owner' as const,
        employeeId: 'emp-001',
        displayName: 'Test User',
        status: 'active' as const,
        scope: { branchIds: ['branch-1'], departmentIds: [] },
      };

      expect(() => {
        const { AuthContextSchema } = require('@attendance/contracts');
        AuthContextSchema.parse(validContext);
      }).not.toThrow();
    });

    it('rejects invalid role', () => {
      const { AuthContextSchema } = require('@attendance/contracts');
      const result = AuthContextSchema.safeParse({
        uid: 'user-123',
        email: 'test@example.com',
        tenantId: 'tenant-abc',
        role: 'InvalidRole',
        employeeId: null,
        displayName: 'Test User',
        status: 'active',
        scope: { branchIds: [], departmentIds: [] },
      });

      expect(result.success).toBe(false);
    });

    it('rejects invalid email', () => {
      const { AuthContextSchema } = require('@attendance/contracts');
      const result = AuthContextSchema.safeParse({
        uid: 'user-123',
        email: 'not-an-email',
        tenantId: 'tenant-abc',
        role: 'Employee',
        employeeId: null,
        displayName: 'Test User',
        status: 'active',
        scope: { branchIds: [], departmentIds: [] },
      });

      expect(result.success).toBe(false);
    });
  });

  describe('CreateTenantInputSchema', () => {
    it('validates a complete input', () => {
      const { CreateTenantInputSchema } = require('@attendance/contracts');
      const result = CreateTenantInputSchema.safeParse({
        name: 'Acme Corp',
        slug: 'acme-corp',
        defaultLocale: 'en',
        ownerDisplayName: 'John Doe',
      });

      expect(result.success).toBe(true);
    });

    it('rejects invalid slug format', () => {
      const { CreateTenantInputSchema } = require('@attendance/contracts');
      const result = CreateTenantInputSchema.safeParse({
        name: 'Acme Corp',
        slug: 'ACME_CORP',
        ownerDisplayName: 'John Doe',
      });

      expect(result.success).toBe(false);
    });

    it('rejects empty name', () => {
      const { CreateTenantInputSchema } = require('@attendance/contracts');
      const result = CreateTenantInputSchema.safeParse({
        name: '',
        slug: 'acme-corp',
        ownerDisplayName: 'John Doe',
      });

      expect(result.success).toBe(false);
    });

    it('rejects slug that is too short', () => {
      const { CreateTenantInputSchema } = require('@attendance/contracts');
      const result = CreateTenantInputSchema.safeParse({
        name: 'Acme Corp',
        slug: 'a',
        ownerDisplayName: 'John Doe',
      });

      expect(result.success).toBe(false);
    });

    it('rejects slug that is too long', () => {
      const { CreateTenantInputSchema } = require('@attendance/contracts');
      const result = CreateTenantInputSchema.safeParse({
        name: 'Acme Corp',
        slug: 'a'.repeat(31),
        ownerDisplayName: 'John Doe',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('BindDeviceInputSchema', () => {
    it('validates a complete input', () => {
      const { BindDeviceInputSchema } = require('@attendance/contracts');
      const result = BindDeviceInputSchema.safeParse({
        deviceId: 'device-123',
        platform: 'mobile',
      });

      expect(result.success).toBe(true);
    });

    it('rejects empty deviceId', () => {
      const { BindDeviceInputSchema } = require('@attendance/contracts');
      const result = BindDeviceInputSchema.safeParse({
        deviceId: '',
        platform: 'mobile',
      });

      expect(result.success).toBe(false);
    });

    it('rejects invalid platform', () => {
      const { BindDeviceInputSchema } = require('@attendance/contracts');
      const result = BindDeviceInputSchema.safeParse({
        deviceId: 'device-123',
        platform: 'desktop',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('BindDeviceResultSchema', () => {
    it('validates a successful result', () => {
      const { BindDeviceResultSchema } = require('@attendance/contracts');
      const result = BindDeviceResultSchema.safeParse({
        success: true,
        message: 'Device bound successfully',
        wasAlreadyBound: false,
        wasPendingReset: false,
      });

      expect(result.success).toBe(true);
    });

    it('validates a re-binding result', () => {
      const { BindDeviceResultSchema } = require('@attendance/contracts');
      const result = BindDeviceResultSchema.safeParse({
        success: true,
        message: 'Device already bound',
        wasAlreadyBound: true,
        wasPendingReset: false,
      });

      expect(result.success).toBe(true);
    });
  });

  describe('CreateTenantResultSchema', () => {
    it('validates a successful result', () => {
      const { CreateTenantResultSchema } = require('@attendance/contracts');
      const result = CreateTenantResultSchema.safeParse({
        success: true,
        tenantId: 'tenant-abc',
        message: 'Tenant created successfully',
      });

      expect(result.success).toBe(true);
    });
  });

  describe('RequestPasswordResetInputSchema', () => {
    it('validates a valid email', () => {
      const { RequestPasswordResetInputSchema } = require('@attendance/contracts');
      const result = RequestPasswordResetInputSchema.safeParse({
        email: 'test@example.com',
      });

      expect(result.success).toBe(true);
    });

    it('rejects invalid email', () => {
      const { RequestPasswordResetInputSchema } = require('@attendance/contracts');
      const result = RequestPasswordResetInputSchema.safeParse({
        email: 'not-an-email',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('RateLimitResultSchema', () => {
    it('validates an allowed result', () => {
      const { RateLimitResultSchema } = require('@attendance/contracts');
      const result = RateLimitResultSchema.safeParse({
        allowed: true,
        remainingAttempts: 4,
        retryAfterSeconds: null,
      });

      expect(result.success).toBe(true);
    });

    it('validates a rate-limited result', () => {
      const { RateLimitResultSchema } = require('@attendance/contracts');
      const result = RateLimitResultSchema.safeParse({
        allowed: false,
        remainingAttempts: 0,
        retryAfterSeconds: 3600,
      });

      expect(result.success).toBe(true);
    });
  });
});
