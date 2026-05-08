import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

interface FCMTokenRegistration {
  tenantId: string;
  userId: string;
  employeeId?: string;
  token: string;
  platform: 'mobile' | 'web';
}

interface NotificationPreferences {
  ATTENDANCE_REJECTED: boolean;
  REQUEST_RECEIVED: boolean;
  REQUEST_APPROVED: boolean;
  REQUEST_REJECTED: boolean;
  AUTO_CHECKOUT_GENERATED: boolean;
  HOLIDAY_DECLARED: boolean;
  DEVICE_CHANGE_APPROVED: boolean;
}

export const registerFCMToken = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const { tenantId, userId, employeeId, token, platform } = data as FCMTokenRegistration;

  if (!tenantId || !userId || !token || !platform) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'tenantId, userId, token, and platform are required',
    );
  }

  if (context.auth.uid !== userId) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'User can only register tokens for themselves',
    );
  }

  const db = admin.firestore();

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
    await existingDoc.ref.update({
      active: true,
      lastRefreshedAt: now,
    });

    return { success: true, action: 'updated' };
  }

  await tokensRef.add({
    token,
    platform,
    createdAt: now,
    lastRefreshedAt: now,
    active: true,
  });

  return { success: true, action: 'created' };
});

export const deregisterFCMToken = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const { tenantId, userId, token } = data;

  if (!tenantId || !userId || !token) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'tenantId, userId, and token are required',
    );
  }

  if (context.auth.uid !== userId) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'User can only deregister their own tokens',
    );
  }

  const db = admin.firestore();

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

  return { success: true };
});

export const saveNotificationPreferences = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const { tenantId, userId, preferences } = data;

  if (!tenantId || !userId || !preferences) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'tenantId, userId, and preferences are required',
    );
  }

  if (context.auth.uid !== userId) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'User can only save their own preferences',
    );
  }

  const db = admin.firestore();

  const prefsRef = db.collection('tenants').doc(tenantId).collection('members').doc(userId);

  await prefsRef
    .collection('metadata')
    .doc('notification_preferences')
    .set({
      ...preferences,
      updatedAt: new Date().toISOString(),
    });

  return { success: true };
});

export const sendNotification = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const { tenantId, userId, type, title, body, data: payload } = data;

  if (!tenantId || !userId || !type || !title) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'tenantId, userId, type, and title are required',
    );
  }

  const db = admin.firestore();

  const tokensRef = db
    .collection('tenants')
    .doc(tenantId)
    .collection('members')
    .doc(userId)
    .collection('fcm_tokens');

  const tokensSnapshot = await tokensRef.where('active', '==', true).get();

  if (tokensSnapshot.empty) {
    return { success: false, reason: 'No active tokens found' };
  }

  const tokens: string[] = [];
  tokensSnapshot.forEach((doc) => {
    const tokenData = doc.data();
    if (tokenData.token) {
      tokens.push(tokenData.token);
    }
  });

  const notification: admin.messaging.Notification = {
    title,
    body: body || '',
  };

  const messagingPayload: admin.messaging.MulticastMessage = {
    tokens,
    notification,
    data: {
      ...payload,
      notificationId: crypto.randomUUID(),
      type,
      timestamp: new Date().toISOString(),
    },
    webpush: {
      fcmOptions: {
        link: payload?.deepLink || '',
      },
    },
  };

  const response = await admin.messaging().sendEachForMulticast(messagingPayload);

  const notificationDoc = {
    type,
    title,
    body: body || '',
    data: payload || {},
    timestamp: new Date().toISOString(),
    read: false,
    deliveryStatus: {
      successCount: response.successCount,
      failureCount: response.failureCount,
    },
  };

  await db
    .collection('tenants')
    .doc(tenantId)
    .collection('members')
    .doc(userId)
    .collection('notifications')
    .add(notificationDoc);

  return {
    success: true,
    sentCount: response.successCount,
    failedCount: response.failureCount,
  };
});

export const notifyAttendanceRejected = functions.firestore
  .document('tenants/{tenantId}/attendance_events/{eventId}')
  .onCreate(async (snapshot, context) => {
    const eventData = snapshot.data();

    if (eventData.verificationState !== 'Rejected') {
      return null;
    }

    const { tenantId } = context.params;
    const employeeId = eventData.employeeId;

    const db = admin.firestore();
    const employeeRef = db
      .collection('tenants')
      .doc(tenantId)
      .collection('employees')
      .doc(employeeId);

    const employeeDoc = await employeeRef.get();

    if (!employeeDoc.exists) {
      return null;
    }

    const employeeData = employeeDoc.data();
    const memberUid = employeeData?.memberUid;

    if (!memberUid) {
      return null;
    }

    const tokensRef = db
      .collection('tenants')
      .doc(tenantId)
      .collection('members')
      .doc(memberUid)
      .collection('fcm_tokens');

    const tokensSnapshot = await tokensRef.where('active', '==', true).get();

    if (tokensSnapshot.empty) {
      return null;
    }

    const tokens: string[] = [];
    tokensSnapshot.forEach((doc) => {
      const tokenData = doc.data();
      if (tokenData.token) {
        tokens.push(tokenData.token);
      }
    });

    const notification: admin.messaging.Notification = {
      title: 'Attendance Rejected',
      body: `Your check-in/out was rejected: ${eventData.reasonCode || 'Verification failed'}`,
    };

    const message: admin.messaging.MulticastMessage = {
      tokens,
      notification,
      data: {
        type: 'ATTENDANCE_REJECTED',
        eventId: snapshot.id,
        reasonCode: eventData.reasonCode || '',
        timestamp: new Date().toISOString(),
      },
    };

    await admin.messaging().sendEachForMulticast(message);

    const prefsRef = db
      .collection('tenants')
      .doc(tenantId)
      .collection('members')
      .doc(memberUid)
      .collection('metadata')
      .doc('notification_preferences');

    const prefsDoc = await prefsRef.get();
    const prefs = prefsDoc.exists ? prefsDoc.data() : null;

    if (!prefs?.ATTENDANCE_REJECTED) {
      return null;
    }

    await db
      .collection('tenants')
      .doc(tenantId)
      .collection('members')
      .doc(memberUid)
      .collection('notifications')
      .add({
        type: 'ATTENDANCE_REJECTED',
        title: notification.title,
        body: notification.body || '',
        data: message.data,
        timestamp: new Date().toISOString(),
        read: false,
      });

    return null;
  });

export const notifyRequestReceived = functions.firestore
  .document('tenants/{tenantId}/requests/{requestId}')
  .onCreate(async (snapshot, context) => {
    const requestData = snapshot.data();
    const { tenantId } = context.params;

    const db = admin.firestore();

    let approverQuery;

    if (requestData.status === 'pending_manager_or_hr') {
      approverQuery = db
        .collection('tenants')
        .doc(tenantId)
        .collection('members')
        .where('status', '==', 'active')
        .where('role', 'in', ['Manager', 'HR']);
    } else if (requestData.status === 'pending_owner_review') {
      approverQuery = db
        .collection('tenants')
        .doc(tenantId)
        .collection('members')
        .where('status', '==', 'active')
        .where('role', '==', 'Owner');
    } else {
      return null;
    }

    const approversSnapshot = await approverQuery.get();

    const batch = db.batch();

    approversSnapshot.forEach((approverDoc) => {
      const notificationRef = approverDoc.ref.collection('notifications').doc();
      batch.set(notificationRef, {
        type: 'REQUEST_RECEIVED',
        title: 'New Request',
        body: `A new ${requestData.requestType} request requires your review`,
        data: {
          requestId: snapshot.id,
          requestType: requestData.requestType,
          employeeId: requestData.employeeId,
        },
        timestamp: new Date().toISOString(),
        read: false,
      });
    });

    await batch.commit();

    return null;
  });

export const notifyRequestDecision = functions.firestore
  .document('tenants/{tenantId}/requests/{requestId}')
  .onUpdate(async (change, context) => {
    const beforeData = change.before.data();
    const afterData = change.after.data();
    const { tenantId } = context.params;

    const statusChanged =
      beforeData.status !== afterData.status &&
      (afterData.status === 'approved' ||
        afterData.status === 'rejected' ||
        afterData.status === 'owner_overridden');

    if (!statusChanged) {
      return null;
    }

    const db = admin.firestore();

    const employeeRef = db
      .collection('tenants')
      .doc(tenantId)
      .collection('employees')
      .doc(afterData.employeeId);

    const employeeDoc = await employeeRef.get();

    if (!employeeDoc.exists) {
      return null;
    }

    const employeeData = employeeDoc.data();
    const memberUid = employeeData?.memberUid;

    if (!memberUid) {
      return null;
    }

    const tokensRef = db
      .collection('tenants')
      .doc(tenantId)
      .collection('members')
      .doc(memberUid)
      .collection('fcm_tokens');

    const tokensSnapshot = await tokensRef.where('active', '==', true).get();

    if (!tokensSnapshot.empty) {
      const tokens: string[] = [];
      tokensSnapshot.forEach((doc) => {
        const tokenData = doc.data();
        if (tokenData.token) {
          tokens.push(tokenData.token);
        }
      });

      const isApproved = afterData.status === 'approved' || afterData.status === 'owner_overridden';
      const notificationType = isApproved ? 'REQUEST_APPROVED' : 'REQUEST_REJECTED';
      const notificationTitle = isApproved ? 'Request Approved' : 'Request Rejected';

      const notification: admin.messaging.Notification = {
        title: notificationTitle,
        body: `Your ${afterData.requestType} request has been ${isApproved ? 'approved' : 'rejected'}`,
      };

      const message: admin.messaging.MulticastMessage = {
        tokens,
        notification,
        data: {
          type: notificationType,
          requestId: context.params.requestId,
          requestType: afterData.requestType,
          status: afterData.status,
        },
      };

      await admin.messaging().sendEachForMulticast(message);
    }

    await db
      .collection('tenants')
      .doc(tenantId)
      .collection('members')
      .doc(memberUid)
      .collection('notifications')
      .add({
        type:
          afterData.status === 'approved' || afterData.status === 'owner_overridden'
            ? 'REQUEST_APPROVED'
            : 'REQUEST_REJECTED',
        title:
          afterData.status === 'approved' || afterData.status === 'owner_overridden'
            ? 'Request Approved'
            : 'Request Rejected',
        body: `Your ${afterData.requestType} request has been ${
          afterData.status === 'approved' || afterData.status === 'owner_overridden'
            ? 'approved'
            : 'rejected'
        }`,
        data: {
          requestId: context.params.requestId,
          requestType: afterData.requestType,
          status: afterData.status,
        },
        timestamp: new Date().toISOString(),
        read: false,
      });

    return null;
  });

export const notifyAutoCheckout = functions.firestore
  .document('tenants/{tenantId}/attendance_events/{eventId}')
  .onCreate(async (snapshot, context) => {
    const eventData = snapshot.data();
    const { tenantId } = context.params;

    if (eventData.eventType !== 'AUTO_CHECK_OUT') {
      return null;
    }

    const db = admin.firestore();

    const employeeRef = db
      .collection('tenants')
      .doc(tenantId)
      .collection('employees')
      .doc(eventData.employeeId);

    const employeeDoc = await employeeRef.get();

    if (!employeeDoc.exists) {
      return null;
    }

    const employeeData = employeeDoc.data();
    const memberUid = employeeData?.memberUid;

    if (!memberUid) {
      return null;
    }

    const tokensRef = db
      .collection('tenants')
      .doc(tenantId)
      .collection('members')
      .doc(memberUid)
      .collection('fcm_tokens');

    const tokensSnapshot = await tokensRef.where('active', '==', true).get();

    if (!tokensSnapshot.empty) {
      const tokens: string[] = [];
      tokensSnapshot.forEach((doc) => {
        const tokenData = doc.data();
        if (tokenData.token) {
          tokens.push(tokenData.token);
        }
      });

      const notification: admin.messaging.Notification = {
        title: 'Auto Check-out',
        body: 'You have been automatically checked out due to signal loss',
      };

      const message: admin.messaging.MulticastMessage = {
        tokens,
        notification,
        data: {
          type: 'AUTO_CHECKOUT_GENERATED',
          eventId: context.params.eventId,
          sessionId: eventData.sessionId,
          timestamp: new Date().toISOString(),
        },
      };

      await admin.messaging().sendEachForMulticast(message);
    }

    await db
      .collection('tenants')
      .doc(tenantId)
      .collection('members')
      .doc(memberUid)
      .collection('notifications')
      .add({
        type: 'AUTO_CHECKOUT_GENERATED',
        title: 'Auto Check-out',
        body: 'You have been automatically checked out due to signal loss',
        data: {
          eventId: context.params.eventId,
          sessionId: eventData.sessionId,
        },
        timestamp: new Date().toISOString(),
        read: false,
      });

    return null;
  });

export const notifyHolidayDeclared = functions.firestore
  .document('tenants/{tenantId}/holidays/{holidayId}')
  .onCreate(async (snapshot, context) => {
    const holidayData = snapshot.data();
    const { tenantId } = context.params;

    if (holidayData.status !== 'active') {
      return null;
    }

    const db = admin.firestore();

    const membersRef = db
      .collection('tenants')
      .doc(tenantId)
      .collection('members')
      .where('status', '==', 'active');

    const membersSnapshot = await membersRef.get();

    const batch = db.batch();

    membersSnapshot.forEach((memberDoc) => {
      const notificationRef = memberDoc.ref.collection('notifications').doc();
      batch.set(notificationRef, {
        type: 'HOLIDAY_DECLARED',
        title: 'Holiday Declared',
        body: `${holidayData.name} has been declared on ${holidayData.date}`,
        data: {
          holidayId: context.params.holidayId,
          holidayName: holidayData.name,
          holidayDate: holidayData.date,
        },
        timestamp: new Date().toISOString(),
        read: false,
      });
    });

    await batch.commit();

    return null;
  });
