import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

interface SessionInvalidationConfig {
  tenantId: string;
  memberUid: string;
  employeeId?: string;
  reason: string;
}

interface RoleChangeConfig {
  tenantId: string;
  memberUid: string;
  employeeId?: string;
  oldRole: string;
  newRole: string;
  changedBy: string;
}

export async function invalidateSessionsForDeactivatedEmployee(
  config: SessionInvalidationConfig,
): Promise<number> {
  const db = admin.firestore();
  const sessionsRef = db
    .collection('tenants')
    .doc(config.tenantId)
    .collection('attendance_sessions');

  const now = new Date().toISOString();

  const activeSessionsQuery = await sessionsRef
    .where('employeeId', '==', config.employeeId)
    .where('status', '==', 'open')
    .get();

  if (activeSessionsQuery.empty) {
    return 0;
  }

  const batch = db.batch();

  activeSessionsQuery.forEach((sessionDoc) => {
    batch.update(sessionDoc.ref, {
      status: 'closed',
      checkOutAt: now,
      finalizationState: 'Final',
      rejectionReasonCode: 'POLICY_VIOLATION_OTHER',
      updatedAt: now,
    });
  });

  await batch.commit();

  const auditEntry = {
    actorUid: 'system',
    actorRole: 'SuperAdmin',
    actionType: 'SESSION_INVALIDATION',
    targetType: 'attendance_session',
    targetId: config.employeeId || config.memberUid,
    reason: config.reason,
    before: null,
    after: { status: 'closed', employeeId: config.employeeId },
    serverTimestamp: new Date().toISOString(),
    sourcePlatform: 'server',
  };

  await db.collection('tenants').doc(config.tenantId).collection('audit_log').add(auditEntry);

  return activeSessionsQuery.size;
}

export async function purgeOfflineQueueForDeactivatedEmployee(
  tenantId: string,
  employeeId: string,
): Promise<number> {
  const db = admin.firestore();

  const queueRef = db.collection('tenants').doc(tenantId).collection('offline_event_queue');

  const queueSnapshot = await queueRef
    .where('employeeId', '==', employeeId)
    .where('status', 'in', ['CapturedLocal', 'PendingVerification'])
    .get();

  if (queueSnapshot.empty) {
    return 0;
  }

  const batch = db.batch();

  queueSnapshot.forEach((doc) => {
    batch.delete(doc.ref);
  });

  await batch.commit();

  return queueSnapshot.size;
}

export async function deregisterFCMTokensForUser(
  tenantId: string,
  memberUid: string,
): Promise<number> {
  const db = admin.firestore();

  const tokensRef = db
    .collection('tenants')
    .doc(tenantId)
    .collection('members')
    .doc(memberUid)
    .collection('fcm_tokens');

  const tokensSnapshot = await tokensRef.where('active', '==', true).get();

  if (tokensSnapshot.empty) {
    return 0;
  }

  const batch = db.batch();

  tokensSnapshot.forEach((tokenDoc) => {
    batch.update(tokenDoc.ref, { active: false });
  });

  await batch.commit();

  return tokensSnapshot.size;
}

export async function handleEmployeeDeactivation(
  tenantId: string,
  memberUid: string,
  employeeId: string,
): Promise<{
  sessionsClosed: number;
  offlineEventsPurged: number;
  tokensDeregistered: number;
}> {
  const reason = 'Employee account deactivated';

  const sessionsClosed = await invalidateSessionsForDeactivatedEmployee({
    tenantId,
    memberUid,
    employeeId,
    reason,
  });

  const offlineEventsPurged = await purgeOfflineQueueForDeactivatedEmployee(tenantId, employeeId);

  const tokensDeregistered = await deregisterFCMTokensForUser(tenantId, memberUid);

  return {
    sessionsClosed,
    offlineEventsPurged,
    tokensDeregistered,
  };
}

export const onEmployeeDeactivated = functions.firestore
  .document('tenants/{tenantId}/members/{memberUid}')
  .onUpdate(async (change, context) => {
    const beforeData = change.before.data();
    const afterData = change.after.data();

    const wasActive = beforeData.status === 'active';
    const isDeactivated = afterData.status !== 'active';

    if (!wasActive || !isDeactivated) {
      return null;
    }

    const { tenantId, memberUid } = context.params;
    const employeeId = afterData.employeeId;

    if (!employeeId) {
      console.log('No employeeId associated with member, skipping session invalidation');
      return null;
    }

    try {
      const result = await handleEmployeeDeactivation(tenantId, memberUid, employeeId);

      console.log('Employee deactivation cleanup completed:', {
        memberUid,
        employeeId,
        ...result,
      });

      return result;
    } catch (error) {
      console.error('Error during employee deactivation cleanup:', error);
      throw error;
    }
  });

export async function logRoleChangeAudit(
  tenantId: string,
  context: RoleChangeConfig,
): Promise<string> {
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

  const docRef = await db
    .collection('tenants')
    .doc(tenantId)
    .collection('audit_log')
    .add(auditEntry);

  return docRef.id;
}

export async function handleRoleChange(
  tenantId: string,
  memberUid: string,
  employeeId: string | undefined,
  oldRole: string,
  newRole: string,
  changedBy: string,
): Promise<{ sessionOwnershipPreserved: boolean }> {
  await logRoleChangeAudit({
    tenantId,
    memberUid,
    employeeId,
    oldRole,
    newRole,
    changedBy,
  });

  let sessionOwnershipPreserved = true;

  if (employeeId && (newRole === 'Manager' || newRole === 'HR' || newRole === 'Owner')) {
    const db = admin.firestore();
    const sessionsRef = db.collection('tenants').doc(tenantId).collection('attendance_sessions');

    const activeSessionsQuery = await sessionsRef
      .where('employeeId', '==', employeeId)
      .where('status', '==', 'open')
      .get();

    sessionOwnershipPreserved = !activeSessionsQuery.empty;
  }

  return { sessionOwnershipPreserved };
}

export const onMemberRoleChanged = functions.firestore
  .document('tenants/{tenantId}/members/{memberUid}')
  .onUpdate(async (change, context) => {
    const beforeData = change.before.data();
    const afterData = change.after.data();

    const oldRole = beforeData.role;
    const newRole = afterData.role;

    if (oldRole === newRole) {
      return null;
    }

    const { tenantId, memberUid } = context.params;

    try {
      const result = await handleRoleChange(
        tenantId,
        memberUid,
        afterData.employeeId,
        oldRole,
        newRole,
        context.auth?.uid || 'system',
      );

      console.log('Role change handled:', {
        memberUid,
        oldRole,
        newRole,
        ...result,
      });

      return result;
    } catch (error) {
      console.error('Error handling role change:', error);
      throw error;
    }
  });

export const invalidateSessionsCallable = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const { tenantId, employeeId, memberUid, reason } = data;

  if (!tenantId || !employeeId || !memberUid) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'tenantId, employeeId, and memberUid are required',
    );
  }

  const result = await invalidateSessionsForDeactivatedEmployee({
    tenantId,
    memberUid,
    employeeId,
    reason: reason || 'Manual session invalidation',
  });

  return {
    success: true,
    sessionsClosed: result,
  };
});
