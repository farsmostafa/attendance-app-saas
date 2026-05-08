import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getFirestore } from '../lib/admin';
import { requireAuth, ApiError, setCorsHeaders, handleOptions } from '../lib/auth';
import type { Role } from '@attendance/contracts';

interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
  blockDurationMs: number;
}

interface RateLimitEntry {
  attempts: number;
  firstAttemptAt: number;
  blockedUntil: number | null;
}

const RATE_LIMIT_CONFIGS: Record<string, RateLimitConfig> = {
  password_reset: { maxAttempts: 3, windowMs: 60 * 60 * 1000, blockDurationMs: 60 * 60 * 1000 },
  login_failed: { maxAttempts: 5, windowMs: 15 * 60 * 1000, blockDurationMs: 15 * 60 * 1000 },
  attendance_submit: { maxAttempts: 10, windowMs: 60 * 1000, blockDurationMs: 60 * 1000 },
  request_submit: { maxAttempts: 20, windowMs: 60 * 60 * 1000, blockDurationMs: 30 * 60 * 1000 },
};

function createRateLimitKey(
  type: string,
  tenantId: string,
  userId: string,
  deviceId?: string,
): string {
  const parts = [`rate_limits`, type, tenantId, userId];
  if (deviceId) parts.push(deviceId);
  return parts.join(':');
}

async function getRateLimitEntry(key: string): Promise<RateLimitEntry | null> {
  const db = getFirestore();
  const doc = await db.doc(key).get();
  if (!doc.exists) return null;
  return doc.data() as RateLimitEntry;
}

async function saveRateLimitEntry(key: string, entry: RateLimitEntry): Promise<void> {
  const db = getFirestore();
  await db.doc(key).set(entry);
}

function checkRateLimit(entry: RateLimitEntry | null, config: RateLimitConfig, now: number) {
  if (!entry) {
    return { allowed: true, remainingAttempts: config.maxAttempts, resetAt: now + config.windowMs };
  }

  if (entry.blockedUntil && entry.blockedUntil > now) {
    return {
      allowed: false,
      remainingAttempts: 0,
      resetAt: entry.blockedUntil,
      blockedUntil: entry.blockedUntil,
    };
  }

  if (entry.firstAttemptAt + config.windowMs < now) {
    return { allowed: true, remainingAttempts: config.maxAttempts, resetAt: now + config.windowMs };
  }

  if (entry.attempts >= config.maxAttempts) {
    return {
      allowed: false,
      remainingAttempts: 0,
      resetAt: now + config.blockDurationMs,
      blockedUntil: now + config.blockDurationMs,
    };
  }

  return {
    allowed: true,
    remainingAttempts: config.maxAttempts - entry.attempts,
    resetAt: entry.firstAttemptAt + config.windowMs,
  };
}

function recordAttempt(
  entry: RateLimitEntry | null,
  config: RateLimitConfig,
  now: number,
): RateLimitEntry {
  if (!entry || entry.firstAttemptAt + config.windowMs < now) {
    return { attempts: 1, firstAttemptAt: now, blockedUntil: null };
  }
  const newAttempts = entry.attempts + 1;
  const shouldBlock = newAttempts >= config.maxAttempts;
  return {
    attempts: newAttempts,
    firstAttemptAt: entry.firstAttemptAt,
    blockedUntil: shouldBlock ? now + config.blockDurationMs : null,
  };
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
    const { type, tenantId, deviceId } = req.body || {};

    if (!type || !tenantId) {
      throw new ApiError('INVALID_ARGUMENT', 'type and tenantId are required', 400);
    }

    const config = RATE_LIMIT_CONFIGS[type];
    if (!config) {
      res.status(200).json({ allowed: true, remainingAttempts: Infinity, resetAt: 0 });
      return;
    }

    const key = createRateLimitKey(type, tenantId, uid, deviceId);
    const now = Date.now();

    const entry = await getRateLimitEntry(key);
    const result = checkRateLimit(entry, config, now);

    if (result.allowed) {
      const newEntry = recordAttempt(entry, config, now);
      await saveRateLimitEntry(key, newEntry);
      res.status(200).json({
        ...result,
        remainingAttempts:
          newEntry.attempts > 0 ? config.maxAttempts - newEntry.attempts : result.remainingAttempts,
      });
      return;
    }

    res.status(200).json(result);
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }
    console.error('Error in checkRateLimit:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
