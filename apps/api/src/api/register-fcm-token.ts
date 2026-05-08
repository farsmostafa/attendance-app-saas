import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getFirestore } from '../lib/admin';
import { requireAuth, ApiError, setCorsHeaders, handleOptions } from '../lib/auth';

interface FCMTokenRegistration {
  tenantId: string;
  userId: string;
  employeeId?: string;
  token: string;
  platform: 'mobile' | 'web';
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
    const { tenantId, userId, employeeId, token, platform } = req.body as FCMTokenRegistration;

    if (!tenantId || !userId || !token || !platform) {
      throw new ApiError(
        'INVALID_ARGUMENT',
        'tenantId, userId, token, and platform are required',
        400,
      );
    }

    if (uid !== userId) {
      throw new ApiError('PERMISSION_DENIED', 'User can only register tokens for themselves', 403);
    }

    const db = getFirestore();
    const tokensRef = db
      .collection('tenants')
      .doc(tenantId)
      .collection('members')
      .doc(userId)
      .collection('fcm_tokens');

    const existingQuery = await tokensRef.where('token', '==', token).limit(1).get();
    const now = new Date().toISOString();

    if (!existingQuery.empty) {
      const existingDoc = existingQuery.docs[0];
      await existingDoc.ref.update({ active: true, lastRefreshedAt: now });
      res.status(200).json({ success: true, action: 'updated' });
      return;
    }

    await tokensRef.add({
      token,
      platform,
      createdAt: now,
      lastRefreshedAt: now,
      active: true,
    });

    res.status(200).json({ success: true, action: 'created' });
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }
    console.error('Error in registerFCMToken:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
