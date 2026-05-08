import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getFirestore } from '../lib/admin';
import { requireAuth, ApiError, setCorsHeaders, handleOptions } from '../lib/auth';

interface NotificationPreferences {
  ATTENDANCE_REJECTED: boolean;
  REQUEST_RECEIVED: boolean;
  REQUEST_APPROVED: boolean;
  REQUEST_REJECTED: boolean;
  AUTO_CHECKOUT_GENERATED: boolean;
  HOLIDAY_DECLARED: boolean;
  DEVICE_CHANGE_APPROVED: boolean;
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
    const { tenantId, userId, preferences } = req.body || {};

    if (!tenantId || !userId || !preferences) {
      throw new ApiError('INVALID_ARGUMENT', 'tenantId, userId, and preferences are required', 400);
    }

    if (uid !== userId) {
      throw new ApiError('PERMISSION_DENIED', 'User can only save their own preferences', 403);
    }

    const db = getFirestore();
    const prefsRef = db
      .collection('tenants')
      .doc(tenantId)
      .collection('members')
      .doc(userId)
      .collection('metadata')
      .doc('notification_preferences');

    await prefsRef.set({
      ...preferences,
      updatedAt: new Date().toISOString(),
    });

    res.status(200).json({ success: true });
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }
    console.error('Error in saveNotificationPreferences:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
