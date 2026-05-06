import { describe, it, expect } from 'vitest';
import {
  canActorPerformAction,
  getRolePermissions,
  getAllPermissions,
  isHigherOrEqualRole,
  ROLE_HIERARCHY,
} from './rbac';
import type { Role, ResourceType, Action } from './rbac';

describe('rbac', () => {
  describe('canActorPerformAction', () => {
    it('allows SuperAdmin to do anything on tenant', () => {
      expect(canActorPerformAction('SuperAdmin', 'tenant', 'create')).toBe(true);
      expect(canActorPerformAction('SuperAdmin', 'tenant', 'delete')).toBe(true);
    });

    it('allows Owner to approve requests', () => {
      expect(canActorPerformAction('Owner', 'request', 'approve')).toBe(true);
      expect(canActorPerformAction('Owner', 'request', 'override')).toBe(true);
    });

    it('allows Manager to read attendance', () => {
      expect(canActorPerformAction('Manager', 'attendance', 'read')).toBe(true);
    });

    it('allows HR to create holidays', () => {
      expect(canActorPerformAction('HR', 'holiday', 'create')).toBe(true);
    });

    it('allows Employee to check in/out', () => {
      expect(canActorPerformAction('Employee', 'attendance', 'create')).toBe(true);
    });

    it('denies Employee from managing members', () => {
      expect(canActorPerformAction('Employee', 'member', 'create')).toBe(false);
      expect(canActorPerformAction('Employee', 'member', 'update')).toBe(false);
    });

    it('denies Employee from accessing audit logs', () => {
      expect(canActorPerformAction('Employee', 'audit', 'read')).toBe(false);
    });

    it('denies Employee from policy changes', () => {
      expect(canActorPerformAction('Employee', 'policy', 'update')).toBe(false);
    });

    it('allows Manager and HR to approve requests', () => {
      expect(canActorPerformAction('Manager', 'request', 'approve')).toBe(true);
      expect(canActorPerformAction('HR', 'request', 'approve')).toBe(true);
    });

    it('handles invalid role gracefully', () => {
      expect(canActorPerformAction('InvalidRole' as Role, 'tenant', 'read')).toBe(false);
    });

    it('denies action not in permission list', () => {
      expect(canActorPerformAction('Employee', 'attendance', 'delete')).toBe(false);
    });
  });

  describe('getRolePermissions', () => {
    it('returns all permissions for SuperAdmin on tenant', () => {
      const permissions = getRolePermissions('SuperAdmin', 'tenant');
      expect(permissions).toContain('create');
      expect(permissions).toContain('read');
      expect(permissions).toContain('update');
      expect(permissions).toContain('delete');
      expect(permissions).toContain('export');
    });

    it('returns empty array for Employee on tenant', () => {
      const permissions = getRolePermissions('Employee', 'tenant');
      expect(permissions).toEqual([]);
    });

    it('returns specific permissions for HR on holiday', () => {
      const permissions = getRolePermissions('HR', 'holiday');
      expect(permissions).toContain('create');
      expect(permissions).toContain('read');
      expect(permissions).toContain('update');
      expect(permissions).toContain('export');
    });

    it('returns empty array for invalid role', () => {
      const permissions = getRolePermissions('InvalidRole' as Role, 'tenant');
      expect(permissions).toEqual([]);
    });
  });

  describe('getAllPermissions', () => {
    it('returns permissions for all resources', () => {
      const permissions = getAllPermissions('Owner');
      expect(permissions).toHaveProperty('tenant');
      expect(permissions).toHaveProperty('member');
      expect(permissions).toHaveProperty('employee');
      expect(permissions).toHaveProperty('branch');
      expect(permissions).toHaveProperty('attendance');
      expect(permissions).toHaveProperty('request');
      expect(permissions).toHaveProperty('policy');
      expect(permissions).toHaveProperty('holiday');
      expect(permissions).toHaveProperty('audit');
    });

    it('returns correct permissions for Owner on request', () => {
      const permissions = getAllPermissions('Owner');
      expect(permissions.request).toContain('override');
    });
  });

  describe('isHigherOrEqualRole', () => {
    it('returns true when roles are equal', () => {
      expect(isHigherOrEqualRole('Manager', 'Manager')).toBe(true);
    });

    it('returns true when actor role is higher', () => {
      expect(isHigherOrEqualRole('Owner', 'Manager')).toBe(true);
      expect(isHigherOrEqualRole('SuperAdmin', 'Employee')).toBe(true);
    });

    it('returns false when actor role is lower', () => {
      expect(isHigherOrEqualRole('Employee', 'Manager')).toBe(false);
      expect(isHigherOrEqualRole('HR', 'Owner')).toBe(false);
    });

    it('SuperAdmin is highest in hierarchy', () => {
      expect(isHigherOrEqualRole('SuperAdmin', 'SuperAdmin')).toBe(true);
      expect(isHigherOrEqualRole('SuperAdmin', 'Owner')).toBe(true);
    });

    it('Employee is lowest in hierarchy', () => {
      expect(isHigherOrEqualRole('Employee', 'Employee')).toBe(true);
      expect(isHigherOrEqualRole('Employee', 'HR')).toBe(false);
    });
  });

  describe('ROLE_HIERARCHY', () => {
    it('defines correct order', () => {
      expect(ROLE_HIERARCHY.Employee).toBe(0);
      expect(ROLE_HIERARCHY.HR).toBe(1);
      expect(ROLE_HIERARCHY.Manager).toBe(2);
      expect(ROLE_HIERARCHY.Owner).toBe(3);
      expect(ROLE_HIERARCHY.SuperAdmin).toBe(4);
    });
  });
});
