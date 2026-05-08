import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAuth } from '../lib/admin';
import {
  resolveAuthContext,
  requireAuth,
  ApiError,
  setCorsHeaders,
  handleOptions,
} from '../lib/auth';
import { writeAuditEntry } from '../lib/audit';
import { ResolveTenantContextResultSchema } from '@attendance/contracts';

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
    const { tenantId } = req.body || {};

    const authCtx = await resolveAuthContext(uid, tenantId);

    const { getFirestore } = await import('../lib/admin');
    const db = getFirestore();

    const tenantsSnap = await db.collectionGroup('members').where('uid', '==', uid).get();

    const availableTenants = tenantsSnap.docs
      .filter((doc) => doc.data().status === 'active')
      .map((doc) => ({
        tenantId: doc.ref.parent.parent!.id,
        name: '',
        slug: '',
        role: doc.data().role,
      }));

    for (const tenant of availableTenants) {
      const tenantDoc = await db.collection('tenants').doc(tenant.tenantId).get();
      if (tenantDoc.exists) {
        tenant.name = tenantDoc.data()!.name;
        tenant.slug = tenantDoc.data()!.slug;
      }
    }

    const result = {
      success: true,
      context: authCtx,
      availableTenants,
    };

    res.status(200).json(ResolveTenantContextResultSchema.parse(result));
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }
    console.error('Error in resolveTenantContext:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
