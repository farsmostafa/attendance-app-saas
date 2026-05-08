import * as functions from 'firebase-functions';
import { getFirestore } from './shared/admin';
import {
  resolveAuthContext,
  wrapCallable,
  AuthError,
  requireOwnerOrAdmin,
} from './shared/auth-context';
import { writeAuditEntry } from './shared/audit';
import {
  CreateTenantInputSchema,
  CreateTenantResultSchema,
} from '@attendance/contracts';

interface CreateTenantInput {
  name: string;
  slug: string;
  defaultLocale?: 'en' | 'ar';
  ownerDisplayName: string;
}

export const createTenant = functions.https.onCall(
  wrapCallable(async (data: unknown, context) => {
    if (!context.auth) {
      throw new AuthError('UNAUTHENTICATED', 'User must be authenticated');
    }

    const uid = context.auth.uid;
    const input = CreateTenantInputSchema.parse(data);

    const db = getFirestore();

    // Check slug uniqueness
    const slugCheck = await db
      .collection('tenants')
      .where('slug', '==', input.slug)
      .limit(1)
      .get();

    if (!slugCheck.empty) {
      throw new AuthError(
        'SLUG_TAKEN',
        'This company slug is already taken. Please choose another.',
      );
    }

    // Check if user already has a tenant as owner
    const existingTenantCheck = await db
      .collectionGroup('members')
      .where('uid', '==', uid)
      .where('role', '==', 'Owner')
      .limit(1)
      .get();

    if (!existingTenantCheck.empty) {
      throw new AuthError(
        'ALREADY_OWNER',
        'You are already an owner of another tenant.',
      );
    }

    const tenantId = `tenant-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();

    // Use Firestore transaction to ensure atomicity
    await db.runTransaction(async (transaction) => {
      // Double-check slug uniqueness inside transaction
      const slugCheckTx = await db
        .collection('tenants')
        .where('slug', '==', input.slug)
        .limit(1)
        .get();

      if (!slugCheckTx.empty) {
        throw new AuthError(
          'SLUG_TAKEN',
          'This company slug is already taken. Please choose another.',
        );
      }

      // Create tenant root document
      const tenantRef = db.collection('tenants').doc(tenantId);
      transaction.set(tenantRef, {
        tenantId,
        name: input.name,
        slug: input.slug,
        status: 'active',
        defaultLocale: input.defaultLocale ?? 'en',
        ownerMemberUid: uid,
        createdAt: now,
        createdBy: uid,
      });

      // Create owner member document
      const memberRef = tenantRef.collection('members').doc(uid);
      transaction.set(memberRef, {
        uid,
        role: 'Owner',
        status: 'active',
        employeeId: null,
        displayName: input.ownerDisplayName,
        email: context.auth!.token.email as string,
        scope: { branchIds: [], departmentIds: [] },
        createdAt: now,
        updatedAt: now,
      });

      // Create default attendance policy
      const policyRef = tenantRef.collection('attendancePolicy').doc('default');
      transaction.set(policyRef, {
        graceMinutesDefault: 15,
        duplicateWindowMinutes: 5,
        offlineMaxAgeHours: 24,
        autoCheckoutAfterMinutes: 60,
        overtimeRoundingMode: 'exact_minutes',
        invalidSequenceHandling: 'reject_immediately',
        mobileVerification: {
          requireDevice: true,
          requireBssid: false,
          requireLocation: true,
        },
        webVerification: {
          requireDevice: true,
          requireLocation: true,
          requireAppCheck: false,
        },
        updatedAt: now,
        updatedBy: uid,
      });
    });

    // Write audit entry
    await writeAuditEntry(tenantId, {
      actorUid: uid,
      actorRole: 'Owner',
      actionType: 'BRANCH_CREATE',
      targetType: 'tenant',
      targetId: tenantId,
      reason: 'Initial tenant creation',
      after: {
        name: input.name,
        slug: input.slug,
        defaultLocale: input.defaultLocale ?? 'en',
      },
      sourcePlatform: context.rawRequest.headers['x-platform'] as 'mobile' | 'web' | 'server' ?? 'web',
    });

    const result = {
      success: true,
      tenantId,
      message: 'Tenant created successfully',
    };

    return CreateTenantResultSchema.parse(result);
  }),
);
