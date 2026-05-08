import * as functions from 'firebase-functions';
import { getFirestore } from './shared/admin';
import {
  resolveAuthContext,
  wrapCallable,
  AuthError,
} from './shared/auth-context';
import { writeAuditEntry } from './shared/audit';
import {
  BindDeviceInputSchema,
  BindDeviceResultSchema,
} from '@attendance/contracts';

interface BindDeviceInput {
  deviceId: string;
  platform: 'mobile' | 'web';
  tenantId?: string;
}

export const bindCurrentDevice = functions.https.onCall(
  wrapCallable(async (data: unknown, context) => {
    if (!context.auth) {
      throw new AuthError('UNAUTHENTICATED', 'User must be authenticated');
    }

    const uid = context.auth.uid;
    const input = BindDeviceInputSchema.parse(data);
    const { deviceId, platform, tenantId } = input;

    const db = getFirestore();

    // Resolve auth context to get tenant membership
    const authCtx = await resolveAuthContext(uid, tenantId);

    if (!authCtx.employeeId) {
      throw new AuthError(
        'NO_EMPLOYEE_RECORD',
        'User does not have an associated employee record. Contact your HR or manager.',
      );
    }

    const employeeRef = db
      .collection('tenants')
      .doc(authCtx.tenantId)
      .collection('employees')
      .doc(authCtx.employeeId);

    const employeeSnap = await employeeRef.get();

    if (!employeeSnap.exists) {
      throw new AuthError(
        'EMPLOYEE_NOT_FOUND',
        'Employee record not found in this tenant',
      );
    }

    const employeeData = employeeSnap.data()!;
    const currentDevice = employeeData.currentDevice;
    const now = new Date().toISOString();

    // Scenario 1: Re-validation (same device already bound)
    if (currentDevice && currentDevice.deviceId === deviceId && currentDevice.status === 'bound') {
      return BindDeviceResultSchema.parse({
        success: true,
        message: 'Device already bound to this employee',
        wasAlreadyBound: true,
        wasPendingReset: false,
      });
    }

    // Scenario 2: Pending reset (after approved device-change)
    if (currentDevice && currentDevice.status === 'pending_reset') {
      // Check if this deviceId is already bound to another employee
      const duplicateCheck = await db
        .collection('tenants')
        .doc(authCtx.tenantId)
        .collection('employees')
        .where('currentDevice.deviceId', '==', deviceId)
        .where('status', '==', 'active')
        .limit(1)
        .get();

      if (!duplicateCheck.empty) {
        const conflictingDoc = duplicateCheck.docs[0];
        if (conflictingDoc.id !== authCtx.employeeId) {
          throw new AuthError(
            'DEVICE_ALREADY_BOUND',
            'This device is already bound to another employee',
          );
        }
      }

      // Update device binding
      await employeeRef.update({
        currentDevice: {
          deviceId,
          boundAt: now,
          boundBy: uid,
          status: 'bound',
        },
        updatedAt: now,
      });

      // Write audit entry
      await writeAuditEntry(authCtx.tenantId, {
        actorUid: uid,
        actorRole: authCtx.role,
        actionType: 'DEVICE_BIND',
        targetType: 'employee',
        targetId: authCtx.employeeId,
        reason: 'Device re-bind after approved device change',
        before: { deviceId: currentDevice.deviceId, status: currentDevice.status },
        after: { deviceId, status: 'bound' },
        sourcePlatform: platform,
      });

      return BindDeviceResultSchema.parse({
        success: true,
        message: 'Device re-bound successfully after reset',
        wasAlreadyBound: false,
        wasPendingReset: true,
      });
    }

    // Scenario 3: First-time binding
    if (!currentDevice || currentDevice.status !== 'bound') {
      // Check if this deviceId is already bound to another employee
      const duplicateCheck = await db
        .collection('tenants')
        .doc(authCtx.tenantId)
        .collection('employees')
        .where('currentDevice.deviceId', '==', deviceId)
        .where('status', '==', 'active')
        .limit(1)
        .get();

      if (!duplicateCheck.empty) {
        const conflictingDoc = duplicateCheck.docs[0];
        if (conflictingDoc.id !== authCtx.employeeId) {
          throw new AuthError(
            'DEVICE_ALREADY_BOUND',
            'This device is already bound to another employee',
          );
        }
      }

      // Set device binding
      await employeeRef.set(
        {
          currentDevice: {
            deviceId,
            boundAt: now,
            boundBy: uid,
            status: 'bound',
          },
          updatedAt: now,
        },
        { merge: true },
      );

      // Write audit entry
      await writeAuditEntry(authCtx.tenantId, {
        actorUid: uid,
        actorRole: authCtx.role,
        actionType: 'DEVICE_BIND',
        targetType: 'employee',
        targetId: authCtx.employeeId,
        reason: 'Initial device binding',
        before: null,
        after: { deviceId, status: 'bound' },
        sourcePlatform: platform,
      });

      return BindDeviceResultSchema.parse({
        success: true,
        message: 'Device bound successfully',
        wasAlreadyBound: false,
        wasPendingReset: false,
      });
    }

    // Fallback: device is bound but to a different deviceId
    throw new AuthError(
      'DEVICE_MISMATCH',
      'A different device is already bound to this employee. Request a device change through your manager.',
    );
  }),
);
