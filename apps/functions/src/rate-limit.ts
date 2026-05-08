import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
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

const NOTIFICATION_THRESHOLDS = {
  manager_notification_threshold: 3,
  owner_notification_threshold: 3,
};

function createRateLimitKey(
  type: string,
  tenantId: string,
  userId: string,
  deviceId?: string,
): string {
  const parts = [`rate_limits`, type, tenantId, userId];
  if (deviceId) {
    parts.push(deviceId);
  }
  return parts.join(':');
}

async function getRateLimitEntry(key: string): Promise<RateLimitEntry | null> {
  const db = admin.firestore();
  const doc = await db.doc(key).get();

  if (!doc.exists) {
    return null;
  }

  return doc.data() as RateLimitEntry;
}

async function saveRateLimitEntry(key: string, entry: RateLimitEntry): Promise<void> {
  const db = admin.firestore();
  await db.doc(key).set(entry);
}

function checkRateLimit(
  entry: RateLimitEntry | null,
  config: RateLimitConfig,
  now: number,
): { allowed: boolean; remainingAttempts: number; resetAt: number; blockedUntil?: number } {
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

function recordAttempt(
  entry: RateLimitEntry | null,
  config: RateLimitConfig,
  now: number,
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

export async function checkAndRecordRateLimit(
  type: string,
  tenantId: string,
  userId: string,
  deviceId?: string,
): Promise<{
  allowed: boolean;
  remainingAttempts: number;
  resetAt: number;
  blockedUntil?: number;
}> {
  const config = RATE_LIMIT_CONFIGS[type];
  if (!config) {
    return { allowed: true, remainingAttempts: Infinity, resetAt: 0 };
  }

  const key = createRateLimitKey(type, tenantId, userId, deviceId);
  const now = Date.now();

  const entry = await getRateLimitEntry(key);
  const result = checkRateLimit(entry, config, now);

  if (result.allowed) {
    const newEntry = recordAttempt(entry, config, now);
    await saveRateLimitEntry(key, newEntry);

    return {
      ...result,
      remainingAttempts:
        newEntry.attempts > 0 ? config.maxAttempts - newEntry.attempts : result.remainingAttempts,
    };
  }

  return result;
}

export async function clearRateLimit(
  type: string,
  tenantId: string,
  userId: string,
  deviceId?: string,
): Promise<void> {
  const key = createRateLimitKey(type, tenantId, userId, deviceId);
  const db = admin.firestore();
  await db.doc(key).delete();
}

export async function notifyOnRepeatedFailures(
  tenantId: string,
  targetUserId: string,
  failedAttempts: number,
  action: string,
): Promise<void> {
  const db = admin.firestore();

  if (failedAttempts < NOTIFICATION_THRESHOLDS.manager_notification_threshold) {
    return;
  }

  const tenantRef = db.collection('tenants').doc(tenantId);
  const membersRef = tenantRef.collection('members');

  let notificationType: 'manager' | 'owner' = 'manager';

  if (failedAttempts >= NOTIFICATION_THRESHOLDS.owner_notification_threshold) {
    notificationType = 'owner';
  }

  const roleFilter = notificationType === 'owner' ? 'Owner' : ['Manager', 'HR'];

  const membersSnapshot = await membersRef
    .where('status', '==', 'active')
    .where('role', 'in', roleFilter)
    .get();

  const batch = db.batch();

  membersSnapshot.forEach((memberDoc) => {
    const notificationRef = memberDoc.ref.collection('notifications').doc();

    batch.set(notificationRef, {
      type: 'RATE_LIMIT_WARNING',
      title: 'Security Alert',
      body: `Repeated failed ${action} attempts detected for user ${targetUserId}`,
      data: {
        targetUserId,
        failedAttempts: String(failedAttempts),
        action,
        notificationType,
      },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      read: false,
    });
  });

  await batch.commit();
}

export const checkRateLimitCallable = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const { type, tenantId, deviceId } = data;

  if (!type || !tenantId) {
    throw new functions.https.HttpsError('invalid-argument', 'type and tenantId are required');
  }

  const config = RATE_LIMIT_CONFIGS[type];
  if (!config) {
    return { allowed: true, remainingAttempts: Infinity, resetAt: 0 };
  }

  const result = await checkAndRecordRateLimit(type, tenantId, context.auth.uid, deviceId);

  return result;
});

export const clearRateLimitCallable = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const { type, tenantId, deviceId } = data;

  if (!type || !tenantId) {
    throw new functions.https.HttpsError('invalid-argument', 'type and tenantId are required');
  }

  await clearRateLimit(type, tenantId, context.auth.uid, deviceId);

  return { success: true };
});

export async function invalidateEmployeeSession(
  tenantId: string,
  employeeId: string,
  reason: string,
): Promise<void> {
  const db = admin.firestore();

  const sessionsRef = db.collection('tenants').doc(tenantId).collection('attendance_sessions');

  const activeSessionsQuery = await sessionsRef
    .where('employeeId', '==', employeeId)
    .where('status', '==', 'open')
    .get();

  const batch = db.batch();
  const now = admin.firestore.FieldValue.serverTimestamp();

  activeSessionsQuery.forEach((sessionDoc) => {
    batch.update(sessionDoc.ref, {
      status: 'closed',
      checkOutAt: now,
      finalizationState: 'Final',
      rejectionReasonCode: 'POLICY_VIOLATION_OTHER',
      updatedAt: now,
    });

    batch.update(sessionDoc.ref, {
      rejectionReasonCode: 'POLICY_VIOLATION_OTHER',
    });
  });

  await batch.commit();

  const auditEntry = {
    actorUid: 'server',
    actorRole: 'SuperAdmin' as Role,
    actionType: 'SESSION_INVALIDATION',
    targetType: 'attendance_session',
    targetId: employeeId,
    reason,
    before: null,
    after: { status: 'closed', employeeId },
    serverTimestamp: new Date().toISOString(),
    sourcePlatform: 'server' as const,
  };

  await db.collection('tenants').doc(tenantId).collection('audit_log').add(auditEntry);
}

export async function purgeOfflineEvents(tenantId: string, employeeId: string): Promise<number> {
  const db = admin.firestore();

  const offlineQueueRef = db.collection('tenants').doc(tenantId).collection('offline_event_queue');

  const queueSnapshot = await offlineQueueRef
    .where('employeeId', '==', employeeId)
    .where('status', 'in', ['CapturedLocal', 'PendingVerification'])
    .get();

  let purgedCount = 0;
  const batch = db.batch();

  queueSnapshot.forEach((doc) => {
    batch.delete(doc.ref);
    purgedCount++;
  });

  if (purgedCount > 0) {
    await batch.commit();
  }

  return purgedCount;
}

export async function deregisterFCMTokensForEmployee(
  tenantId: string,
  memberUid: string,
  employeeId?: string,
): Promise<number> {
  const db = admin.firestore();

  let tokensQuery = db
    .collection('tenants')
    .doc(tenantId)
    .collection('members')
    .doc(memberUid)
    .collection('fcm_tokens');

  const tokensSnapshot = await tokensQuery.get();

  let deregisteredCount = 0;
  const batch = db.batch();

  tokensSnapshot.forEach((tokenDoc) => {
    batch.update(tokenDoc.ref, { active: false });
    deregisteredCount++;
  });

  if (deregisteredCount > 0) {
    await batch.commit();
  }

  return deregisteredCount;
}

export async function handleDeactivatedEmployee(
  tenantId: string,
  employeeId: string,
  memberUid: string,
): Promise<{
  sessionsClosed: number;
  offlineEventsPurged: number;
  tokensDeregistered: number;
}> {
  const db = admin.firestore();

  let sessionsClosed = 0;
  const sessionsRef = db.collection('tenants').doc(tenantId).collection('attendance_sessions');

  const activeSessionsQuery = await sessionsRef
    .where('employeeId', '==', employeeId)
    .where('status', '==', 'open')
    .get();

  const batch = db.batch();
  const now = new Date().toISOString();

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

  const offlineEventsPurged = await purgeOfflineEvents(tenantId, employeeId);

  const tokensDeregistered = await deregisterFCMTokensForEmployee(tenantId, memberUid, employeeId);

  return {
    sessionsClosed,
    offlineEventsPurged,
    tokensDeregistered,
  };
}

export async function logRoleChange(
  tenantId: string,
  context: {
    memberUid: string;
    oldRole: Role;
    newRole: Role;
    changedBy: string;
    employeeId?: string;
  },
): Promise<void> {
  const db = admin.firestore();

  const auditEntry = {
    actorUid: context.changedBy,
    actorRole: context.newRole,
    actionType: 'ROLE_CHANGE',
    targetType: 'member',
    targetId: context.memberUid,
    reason: `Role changed from ${context.oldRole} to ${context.newRole}`,
    before: { role: context.oldRole },
    after: { role: context.newRole },
    serverTimestamp: new Date().toISOString(),
    sourcePlatform: 'server',
  };

  await db.collection('tenants').doc(tenantId).collection('audit_log').add(auditEntry);
}

export async function preserveSessionOnRoleChange(
  tenantId: string,
  employeeId: string,
  newRole: Role,
): Promise<boolean> {
  if (newRole !== 'Manager' && newRole !== 'HR') {
    return true;
  }

  return true;
}
