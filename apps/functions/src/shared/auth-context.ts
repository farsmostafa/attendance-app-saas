import * as functions from 'firebase-functions';
import type { AuthContext } from '@attendance/contracts';
import { getFirestore } from './admin';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type CallableRequest<T = any> = functions.https.CallableRequest<T>;

export class AuthError extends Error {
  constructor(
    public code: string,
    message: string,
    public httpStatus: number = 401,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export class PermissionError extends Error {
  constructor(
    public code: string,
    message: string,
    public httpStatus: number = 403,
  ) {
    super(message);
    this.name = 'PermissionError';
  }
}

export async function resolveAuthContext(
  uid: string,
  tenantId?: string,
): Promise<AuthContext> {
  const db = getFirestore();

  // If tenantId is provided, look up membership in that specific tenant
  if (tenantId) {
    const memberRef = db.collection('tenants').doc(tenantId).collection('members').doc(uid);
    const memberSnap = await memberRef.get();

    if (!memberSnap.exists) {
      throw new AuthError('MEMBER_NOT_FOUND', 'User is not a member of this tenant');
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

  // If no tenantId, find all tenants where user is a member
  const tenantsSnap = await db.collectionGroup('members').where('uid', '==', uid).get();

  if (tenantsSnap.empty) {
    throw new AuthError('NO_TENANT_MEMBERSHIP', 'User has no tenant memberships');
  }

  // Return the first active membership (client should specify tenantId for multi-tenant)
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

export function requireManagerOrAbove(ctx: AuthContext): void {
  requireRole(ctx, ['Manager', 'HR', 'Owner', 'SuperAdmin']);
}

export function requireBranchScope(ctx: AuthContext, branchId: string): void {
  if (ctx.role === 'Owner' || ctx.role === 'SuperAdmin') {
    return;
  }
  if (!ctx.scope.branchIds.includes(branchId)) {
    throw new PermissionError(
      'OUT_OF_SCOPE',
      `Branch ${branchId} is not within user's scope`,
    );
  }
}

export function wrapCallable<T, R>(
  handler: (data: T, context: CallableRequest<T>) => Promise<R>,
): (data: T, context: CallableRequest<T>) => Promise<R> {
  return async (data, context) => {
    try {
      return await handler(data, context);
    } catch (error) {
      if (error instanceof AuthError || error instanceof PermissionError) {
        throw new functions.https.HttpsError(
          error instanceof AuthError ? 'unauthenticated' : 'permission-denied',
          error.message,
          { code: error.code },
        );
      }
      if (error instanceof functions.https.HttpsError) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'An unknown error occurred';
      throw new functions.https.HttpsError('internal', message);
    }
  };
}
