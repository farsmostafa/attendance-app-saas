import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAuth } from '../lib/admin';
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
    const auth = getAuth();

    const userRecord = await auth.getUser(uid);

    res.status(200).json({
      uid: userRecord.uid,
      email: userRecord.email,
      displayName: userRecord.displayName,
      emailVerified: userRecord.emailVerified,
      phoneNumber: userRecord.phoneNumber,
      photoURL: userRecord.photoURL,
      disabled: userRecord.disabled,
      metadata: {
        creationTime: userRecord.metadata.creationTime,
        lastSignInTime: userRecord.metadata.lastSignInTime,
      },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }
    console.error('Error in getAuthUserProfile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
