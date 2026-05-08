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

    const uid = requireAuth({ uid: req.headers.authorization?.replace('Bearer ', '') });
    const { tenantId, userId, token } = req.body || {};

    if (!tenantId || !userId || !token) {
      throw new ApiError('INVALID_ARGUMENT', 'tenantId, userId, and token are required', 400);
    }

    if (uid !== userId) {
      throw new ApiError('PERMISSION_DENIED', 'User can only deregister their own tokens', 403);
    }

    const db = getFirestore();
    const tokensRef = db
      .collection('tenants')
      .doc(tenantId)
      .collection('members')
      .doc(userId)
      .collection('fcm_tokens');

    const tokenQuery = await tokensRef.where('token', '==', token).limit(1).get();

    if (!tokenQuery.empty) {
      await tokenQuery.docs[0].ref.update({ active: false });
    }

    res.status(200).json({ success: true });
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }
    console.error('Error in deregisterFCMToken:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
