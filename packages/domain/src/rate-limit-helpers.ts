import type { Role } from '@attendance/contracts';

export interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
  blockDurationMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remainingAttempts: number;
  resetAt: number;
  blockedUntil?: number;
}

export interface RateLimitEntry {
  attempts: number;
  firstAttemptAt: number;
  blockedUntil: number | null;
}

const RATE_LIMIT_CONFIGS: Record<string, RateLimitConfig> = {
  password_reset: {
    maxAttempts: 3,
    windowMs: 60 * 60 * 1000,
    blockDurationMs: 60 * 60 * 1000,
  },
  login_failed: {
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000,
    blockDurationMs: 15 * 60 * 1000,
  },
  attendance_submit: {
    maxAttempts: 10,
    windowMs: 60 * 1000,
    blockDurationMs: 60 * 1000,
  },
  request_submit: {
    maxAttempts: 20,
    windowMs: 60 * 60 * 1000,
    blockDurationMs: 30 * 60 * 1000,
  },
};

export function createRateLimitKey(
  type: string,
  tenantId: string,
  userId: string,
  deviceId?: string,
): string {
  const parts = [type, tenantId, userId];
  if (deviceId) {
    parts.push(deviceId);
  }
  return parts.join(':');
}

export function checkRateLimit(
  entry: RateLimitEntry | null,
  config: RateLimitConfig,
  now: number = Date.now(),
): RateLimitResult {
  if (!entry) {
    return {
      allowed: true,
      remainingAttempts: config.maxAttempts,
      resetAt: now + config.windowMs,
    };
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
    return {
      allowed: true,
      remainingAttempts: config.maxAttempts,
      resetAt: now + config.windowMs,
    };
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

export function recordAttempt(
  entry: RateLimitEntry | null,
  config: RateLimitConfig,
  now: number = Date.now(),
): RateLimitEntry {
  if (!entry || entry.firstAttemptAt + config.windowMs < now) {
    return {
      attempts: 1,
      firstAttemptAt: now,
      blockedUntil: null,
    };
  }

  const newAttempts = entry.attempts + 1;
  const shouldBlock = newAttempts >= config.maxAttempts;

  return {
    attempts: newAttempts,
    firstAttemptAt: entry.firstAttemptAt,
    blockedUntil: shouldBlock ? now + config.blockDurationMs : null,
  };
}

export function clearRateLimit(_entry: RateLimitEntry | null): RateLimitEntry | null {
  return null;
}

export function getConfig(type: string): RateLimitConfig | null {
  return RATE_LIMIT_CONFIGS[type] || null;
}

export const NOTIFICATION_THRESHOLDS = {
  manager_notification_threshold: 3,
  owner_notification_threshold: 3,
} as const;

export function shouldNotifyManager(failedAttempts: number): boolean {
  return failedAttempts >= NOTIFICATION_THRESHOLDS.manager_notification_threshold;
}

export function shouldNotifyOwner(failedAttempts: number): boolean {
  return failedAttempts >= NOTIFICATION_THRESHOLDS.owner_notification_threshold;
}

export interface RoleChangeContext {
  employeeId: string;
  tenantId: string;
  memberUid: string;
  oldRole: Role;
  newRole: Role;
  changedBy: string;
}

export function preserveSessionOwnership(
  currentOwnerId: string,
  roleChangeContext: RoleChangeContext,
): boolean {
  return currentOwnerId === roleChangeContext.memberUid;
}

export function needsRoleReevaluation(currentRole: Role, navigationRole: Role | null): boolean {
  return currentRole !== navigationRole;
}
