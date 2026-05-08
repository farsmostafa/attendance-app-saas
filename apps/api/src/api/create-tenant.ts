import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getFirestore } from '../lib/admin';
import {
  requireAuth,
  requireOwnerOrAdmin,
  ApiError,
  setCorsHeaders,
  handleOptions,
} from '../lib/auth';
import { writeAuditEntry } from '../lib/audit';
import { CreateTenantInputSchema, CreateTenantResultSchema } from '@attendance/contracts';

interface CreateTenantInput {
  name: string;
  slug: string;
  defaultLocale?: 'en' | 'ar';
  ownerDisplayName: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    handleOptions(res);
    return;
  }

  setCorsHeaders(res);

  try {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    const uid = requireAuth({ uid: req.headers.authorization?.replace('Bearer ', '') });
    const input = CreateTenantInputSchema.parse(req.body);
    const db = getFirestore();

    const slugCheck = await db.collection('tenants').where('slug', '==', input.slug).limit(1).get();

    if (!slugCheck.empty) {
      throw new ApiError(
        'SLUG_TAKEN',
        'This company slug is already taken. Please choose another.',
      );
    }

    const existingTenantCheck = await db
      .collectionGroup('members')
      .where('uid', '==', uid)
      .where('role', '==', 'Owner')
      .limit(1)
      .get();

    if (!existingTenantCheck.empty) {
      throw new ApiError('ALREADY_OWNER', 'You are already an owner of another tenant.');
    }

    const tenantId = `tenant-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();

    await db.runTransaction(async (transaction) => {
      const slugCheckTx = await db
        .collection('tenants')
        .where('slug', '==', input.slug)
        .limit(1)
        .get();

      if (!slugCheckTx.empty) {
        throw new ApiError(
          'SLUG_TAKEN',
          'This company slug is already taken. Please choose another.',
        );
      }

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

      const memberRef = tenantRef.collection('members').doc(uid);
      transaction.set(memberRef, {
        uid,
        role: 'Owner',
        status: 'active',
        employeeId: null,
        displayName: input.ownerDisplayName,
        email: (req.headers['x-user-email'] as string) || '',
        scope: { branchIds: [], departmentIds: [] },
        createdAt: now,
        updatedAt: now,
      });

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
      sourcePlatform: (req.headers['x-platform'] as 'mobile' | 'web' | 'server') ?? 'web',
    });

    const result = {
      success: true,
      tenantId,
      message: 'Tenant created successfully',
    };

    res.status(200).json(CreateTenantResultSchema.parse(result));
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }
    console.error('Error in createTenant:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
