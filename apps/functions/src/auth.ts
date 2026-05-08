import * as functions from 'firebase-functions';
import { getAuth, getFirestore } from './shared/admin';
import {
  resolveAuthContext,
  wrapCallable,
  AuthError,
} from './shared/auth-context';
import { writeAuditEntry } from './shared/audit';
import {
  ResolveTenantContextResultSchema,
  AuthContextSchema,
} from '@attendance/contracts';

interface ResolveTenantContextInput {
  tenantId?: string;
}

export const resolveTenantContext = functions.https.onCall(
  wrapCallable(async (data: ResolveTenantContextInput, context) => {
    if (!context.auth) {
      throw new AuthError('UNAUTHENTICATED', 'User must be authenticated');
    }

    const uid = context.auth.uid;
    const { tenantId } = data;

    const authCtx = await resolveAuthContext(uid, tenantId);

    // Get all available tenants for this user
    const db = getFirestore();
    const tenantsSnap = await db.collectionGroup('members').where('uid', '==', uid).get();

    const availableTenants = tenantsSnap.docs
      .filter((doc) => doc.data().status === 'active')
      .map((doc) => ({
        tenantId: doc.ref.parent.parent!.id,
        name: '',
        slug: '',
        role: doc.data().role,
      }));

    // Fetch tenant names
    for (const tenant of availableTenants) {
      const tenantDoc = await db.collection('tenants').doc(tenant.tenantId).get();
      if (tenantDoc.exists) {
        tenant.name = tenantDoc.data()!.name;
        tenant.slug = tenantDoc.data()!.slug;
      }
    }

    const result = {
      success: true,
      context: authCtx,
      availableTenants,
    };

    return ResolveTenantContextResultSchema.parse(result);
  }),
);

export const getAuthUserProfile = functions.https.onCall(
  wrapCallable(async (_data, context) => {
    if (!context.auth) {
      throw new AuthError('UNAUTHENTICATED', 'User must be authenticated');
    }

    const uid = context.auth.uid;
    const auth = getAuth();

    const userRecord = await auth.getUser(uid);

    return {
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
    };
  }),
);
