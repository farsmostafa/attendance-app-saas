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
    const { type, tenantId, deviceId } = req.body || {};

    if (!type || !tenantId) {
      throw new ApiError('INVALID_ARGUMENT', 'type and tenantId are required', 400);
    }

    const key = [`rate_limits`, type, tenantId, uid, deviceId].filter(Boolean).join(':');
    const db = getFirestore();
    await db.doc(key).delete();

    res.status(200).json({ success: true });
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }
    console.error('Error in clearRateLimit:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
