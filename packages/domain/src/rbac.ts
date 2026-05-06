import type { Role } from '@attendance/contracts';

export type ResourceType =
  | 'tenant'
  | 'member'
  | 'employee'
  | 'branch'
  | 'wifiNode'
  | 'attendance'
  | 'request'
  | 'policy'
  | 'holiday'
  | 'audit';

export type Action = 'create' | 'read' | 'update' | 'delete' | 'approve' | 'override' | 'export';

const RBAC_MATRIX: Record<Role, Record<ResourceType, Action[]>> = {
  SuperAdmin: {
    tenant: ['create', 'read', 'update', 'delete', 'export'],
    member: ['create', 'read', 'update', 'delete', 'export'],
    employee: ['create', 'read', 'update', 'delete', 'export'],
    branch: ['create', 'read', 'update', 'delete', 'export'],
    wifiNode: ['create', 'read', 'update', 'delete', 'export'],
    attendance: ['create', 'read', 'update', 'delete', 'export'],
    request: ['create', 'read', 'update', 'delete', 'approve', 'override', 'export'],
    policy: ['create', 'read', 'update', 'delete', 'export'],
    holiday: ['create', 'read', 'update', 'delete', 'export'],
    audit: ['read', 'export'],
  },
  Owner: {
    tenant: ['read', 'update'],
    member: ['create', 'read', 'update', 'delete', 'export'],
    employee: ['create', 'read', 'update', 'delete', 'export'],
    branch: ['create', 'read', 'update', 'delete', 'export'],
    wifiNode: ['create', 'read', 'update', 'delete', 'export'],
    attendance: ['create', 'read', 'update', 'delete', 'export'],
    request: ['create', 'read', 'update', 'approve', 'override', 'export'],
    policy: ['create', 'read', 'update', 'export'],
    holiday: ['create', 'read', 'update', 'delete', 'export'],
    audit: ['read', 'export'],
  },
  Manager: {
    tenant: ['read'],
    member: ['read', 'export'],
    employee: ['create', 'read', 'update', 'export'],
    branch: ['read'],
    wifiNode: ['read'],
    attendance: ['read', 'update', 'export'],
    request: ['read', 'approve', 'export'],
    policy: ['read'],
    holiday: ['read'],
    audit: ['read'],
  },
  HR: {
    tenant: ['read'],
    member: ['read', 'export'],
    employee: ['create', 'read', 'update', 'export'],
    branch: ['read'],
    wifiNode: ['read'],
    attendance: ['read', 'update', 'export'],
    request: ['read', 'approve', 'export'],
    policy: ['read'],
    holiday: ['create', 'read', 'update', 'export'],
    audit: ['read'],
  },
  Employee: {
    tenant: [],
    member: [],
    employee: ['read'],
    branch: ['read'],
    wifiNode: [],
    attendance: ['create', 'read'],
    request: ['create', 'read'],
    policy: ['read'],
    holiday: ['read'],
    audit: [],
  },
};

export function canActorPerformAction(
  role: Role,
  resource: ResourceType,
  action: Action,
): boolean {
  const permissions = RBAC_MATRIX[role]?.[resource];
  if (!permissions) {
    return false;
  }
  return permissions.includes(action);
}

export function getRolePermissions(
  role: Role,
  resource: ResourceType,
): Action[] {
  return RBAC_MATRIX[role]?.[resource] ?? [];
}

export function getAllPermissions(role: Role): Record<ResourceType, Action[]> {
  return { ...RBAC_MATRIX[role] };
}

export function isHigherOrEqualRole(
  actorRole: Role,
  targetRole: Role,
): boolean {
  const hierarchy: Record<Role, number> = {
    Employee: 0,
    HR: 1,
    Manager: 2,
    Owner: 3,
    SuperAdmin: 4,
  };

  return (hierarchy[actorRole] ?? 0) >= (hierarchy[targetRole] ?? 0);
}

export const ROLE_HIERARCHY: Record<Role, number> = {
  Employee: 0,
  HR: 1,
  Manager: 2,
  Owner: 3,
  SuperAdmin: 4,
};
