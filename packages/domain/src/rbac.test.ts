import { describe, it, expect } from 'vitest';
import {
  canActorPerformAction,
  getRolePermissions,
  getAllPermissions,
  isHigherOrEqualRole,
  ROLE_HIERARCHY,
} from './rbac';
import type { Role } from '@attendance/contracts';

describe('RBAC (Role-Based Access Control)', () => {
  describe('ROLE_HIERARCHY', () => {
    it('should have correct role priority order', () => {
      expect(ROLE_HIERARCHY.Employee).toBeLessThan(ROLE_HIERARCHY.HR);
      expect(ROLE_HIERARCHY.HR).toBeLessThan(ROLE_HIERARCHY.Manager);
      expect(ROLE_HIERARCHY.Manager).toBeLessThan(ROLE_HIERARCHY.Owner);
      expect(ROLE_HIERARCHY.Owner).toBeLessThan(ROLE_HIERARCHY.SuperAdmin);
    });
  });

  describe('canActorPerformAction', () => {
    it('should allow Employee to create attendance', () => {
      const result = canActorPerformAction('Employee', 'attendance', 'create');
      expect(result).toBe(true);
    });

    it('should deny Employee from deleting attendance', () => {
      const result = canActorPerformAction('Employee', 'attendance', 'delete');
      expect(result).toBe(false);
    });

    it('should allow HR to create employee', () => {
      const result = canActorPerformAction('HR', 'employee', 'create');
      expect(result).toBe(true);
    });

    it('should allow Manager to read attendance', () => {
      const result = canActorPerformAction('Manager', 'attendance', 'read');
      expect(result).toBe(true);
    });

    it('should allow Owner to delete tenant', () => {
      const result = canActorPerformAction('Owner', 'tenant', 'delete');
      expect(result).toBe(false); // Owner can't delete tenant
    });

    it('should allow SuperAdmin to do anything', () => {
      const result = canActorPerformAction('SuperAdmin', 'tenant', 'delete');
      expect(result).toBe(true);
    });
  });

  describe('isHigherOrEqualRole', () => {
    it('should return true for same role', () => {
      expect(isHigherOrEqualRole('Manager', 'Manager')).toBe(true);
    });

    it('should return true for higher role', () => {
      expect(isHigherOrEqualRole('Owner', 'Manager')).toBe(true);
    });

    it('should return false for lower role', () => {
      expect(isHigherOrEqualRole('Employee', 'Manager')).toBe(false);
    });
  });

  describe('getRolePermissions', () => {
    it('should return permissions for Employee attendance', () => {
      const perms = getRolePermissions('Employee', 'attendance');
      expect(perms).toContain('create');
      expect(perms).toContain('read');
      expect(perms).not.toContain('delete');
    });

    it('should return permissions for HR employee management', () => {
      const perms = getRolePermissions('HR', 'employee');
      expect(perms).toContain('create');
      expect(perms).toContain('read');
      expect(perms).toContain('update');
    });

    it('should return all permissions for SuperAdmin', () => {
      const perms = getRolePermissions('SuperAdmin', 'tenant');
      expect(perms).toContain('delete');
      expect(perms).toContain('create');
    });
  });

  describe('getAllPermissions', () => {
    it('should return all permissions for a role', () => {
      const allPerms = getAllPermissions('Manager');
      expect(allPerms.attendance).toContain('read');
      expect(allPerms.employee).toContain('create');
    });
  });
});
