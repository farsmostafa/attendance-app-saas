import type { AuthContext } from '@attendance/contracts';
import { getFirestore } from './admin';

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 401,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class PermissionError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 403,
  ) {
    super(message);
    this.name = 'PermissionError';
  }
}

export async function resolveAuthContext(uid: string, tenantId?: string): Promise<AuthContext> {
  const db = getFirestore();

  if (tenantId) {
    const memberRef = db.collection('tenants').doc(tenantId).collection('members').doc(uid);
    const memberSnap = await memberRef.get();

    if (!memberSnap.exists) {
      throw new ApiError('MEMBER_NOT_FOUND', 'User is not a member of this tenant');
    }

    const memberData = memberSnap.data()!;

    if (memberData.status !== 'active') {
      throw new PermissionError('MEMBER_INACTIVE', 'Membership is not active');
    }

    return {
      uid,
      email: memberData.email,
      tenantId,
      role: memberData.role,
      employeeId: memberData.employeeId ?? null,
      displayName: memberData.displayName,
      status: memberData.status,
      scope: memberData.scope ?? { branchIds: [], departmentIds: [] },
    };
  }

  const tenantsSnap = await db.collectionGroup('members').where('uid', '==', uid).get();

  if (tenantsSnap.empty) {
    throw new ApiError('NO_TENANT_MEMBERSHIP', 'User has no tenant memberships');
  }

  for (const doc of tenantsSnap.docs) {
    const memberData = doc.data();
    if (memberData.status === 'active') {
      const tenantId = doc.ref.parent.parent!.id;
      return {
        uid,
        email: memberData.email,
        tenantId,
        role: memberData.role,
        employeeId: memberData.employeeId ?? null,
        displayName: memberData.displayName,
        status: memberData.status,
        scope: memberData.scope ?? { branchIds: [], departmentIds: [] },
      };
    }
  }

  throw new PermissionError('NO_ACTIVE_MEMBERSHIP', 'User has no active tenant memberships');
}

export function requireAuth(context: { uid?: string }): string {
  if (!context.uid) {
    throw new ApiError('UNAUTHENTICATED', 'Authentication required');
  }
  return context.uid;
}

export function requireRole(ctx: AuthContext, allowedRoles: string[]): void {
  if (!allowedRoles.includes(ctx.role)) {
    throw new PermissionError(
      'INSUFFICIENT_ROLE',
      `Role ${ctx.role} is not authorized. Required: ${allowedRoles.join(', ')}`,
    );
  }
}

export function requireOwnerOrAdmin(ctx: AuthContext): void {
  requireRole(ctx, ['Owner', 'SuperAdmin']);
}
