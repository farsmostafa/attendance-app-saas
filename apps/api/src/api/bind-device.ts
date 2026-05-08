import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getFirestore } from '../lib/admin';
import {
  requireAuth,
  resolveAuthContext,
  ApiError,
  setCorsHeaders,
  handleOptions,
} from '../lib/auth';
import { writeAuditEntry } from '../lib/audit';
import { BindDeviceInputSchema, BindDeviceResultSchema } from '@attendance/contracts';

interface BindDeviceInput {
  deviceId: string;
  platform: 'mobile' | 'web';
  tenantId?: string;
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
    const input = BindDeviceInputSchema.parse(req.body);
    const { deviceId, platform, tenantId } = input;

    const authCtx = await resolveAuthContext(uid, tenantId);

    if (!authCtx.employeeId) {
      throw new ApiError(
        'NO_EMPLOYEE_RECORD',
        'User does not have an associated employee record. Contact your HR or manager.',
        400,
      );
    }

    const db = getFirestore();
    const employeeRef = db
      .collection('tenants')
      .doc(authCtx.tenantId)
      .collection('employees')
      .doc(authCtx.employeeId);

    const employeeSnap = await employeeRef.get();

    if (!employeeSnap.exists) {
      throw new ApiError('EMPLOYEE_NOT_FOUND', 'Employee record not found in this tenant', 404);
    }

    const employeeData = employeeSnap.data()!;
    const currentDevice = employeeData.currentDevice;
    const now = new Date().toISOString();

    if (currentDevice && currentDevice.deviceId === deviceId && currentDevice.status === 'bound') {
      res.status(200).json(
        BindDeviceResultSchema.parse({
          success: true,
          message: 'Device already bound to this employee',
          wasAlreadyBound: true,
          wasPendingReset: false,
        }),
      );
      return;
    }

    if (currentDevice && currentDevice.status === 'pending_reset') {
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
          throw new ApiError(
            'DEVICE_ALREADY_BOUND',
            'This device is already bound to another employee',
            409,
          );
        }
      }

      await employeeRef.update({
        currentDevice: {
          deviceId,
          boundAt: now,
          boundBy: uid,
          status: 'bound',
        },
        updatedAt: now,
      });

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

      res.status(200).json(
        BindDeviceResultSchema.parse({
          success: true,
          message: 'Device re-bound successfully after reset',
          wasAlreadyBound: false,
          wasPendingReset: true,
        }),
      );
      return;
    }

    if (!currentDevice || currentDevice.status !== 'bound') {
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
          throw new ApiError(
            'DEVICE_ALREADY_BOUND',
            'This device is already bound to another employee',
            409,
          );
        }
      }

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

      res.status(200).json(
        BindDeviceResultSchema.parse({
          success: true,
          message: 'Device bound successfully',
          wasAlreadyBound: false,
          wasPendingReset: false,
        }),
      );
      return;
    }

    throw new ApiError(
      'DEVICE_MISMATCH',
      'A different device is already bound to this employee. Request a device change through your manager.',
      400,
    );
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }
    console.error('Error in bindCurrentDevice:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
