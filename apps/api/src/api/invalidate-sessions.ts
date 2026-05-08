import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getFirestore } from '../lib/admin';
import { requireAuth, ApiError, setCorsHeaders, handleOptions } from '../lib/auth';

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

    requireAuth({ uid: req.headers.authorization?.replace('Bearer ', '') });
    const { tenantId, employeeId, memberUid, reason } = req.body || {};

    if (!tenantId || !employeeId || !memberUid) {
      throw new ApiError(
        'INVALID_ARGUMENT',
        'tenantId, employeeId, and memberUid are required',
        400,
      );
    }

    const db = getFirestore();
    const sessionsRef = db.collection('tenants').doc(tenantId).collection('attendanceSessions');
    const now = new Date().toISOString();

    const activeSessionsQuery = await sessionsRef
      .where('employeeId', '==', employeeId)
      .where('status', '==', 'open')
      .get();

    let sessionsClosed = 0;
    const batch = db.batch();

    activeSessionsQuery.forEach((sessionDoc) => {
      batch.update(sessionDoc.ref, {
        status: 'closed',
        checkOutAt: now,
        finalizationState: 'Final',
        rejectionReasonCode: 'POLICY_VIOLATION_OTHER',
        updatedAt: now,
      });
      sessionsClosed++;
    });

    await batch.commit();

    res.status(200).json({
      success: true,
      sessionsClosed,
    });
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }
    console.error('Error in invalidateSessions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
