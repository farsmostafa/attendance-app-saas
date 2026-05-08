import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const ARCHIVE_COLLECTION = 'audit_archive';
const HOT_COLLECTION = 'audit_log';
const ARCHIVE_THRESHOLD_MONTHS = 12;

interface ArchiveStats {
  archivedCount: number;
  deletedCount: number;
  errors: string[];
}

export const archiveOldAuditEntries = functions.pubsub
  .schedule('every 24 hours')
  .onRun(async (context) => {
    const db = admin.firestore();

    const tenantsSnapshot = await db.collection('tenants').get();

    const results: Record<string, ArchiveStats> = {};

    for (const tenantDoc of tenantsSnapshot.docs) {
      const tenantId = tenantDoc.id;

      try {
        const result = await archiveAuditEntriesForTenant(db, tenantId);
        results[tenantId] = result;

        console.log(`Archived audit entries for tenant ${tenantId}:`, result);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        results[tenantId] = {
          archivedCount: 0,
          deletedCount: 0,
          errors: [message],
        };
        console.error(`Error archiving audit entries for tenant ${tenantId}:`, error);
      }
    }

    return results;
  });

async function archiveAuditEntriesForTenant(
  db: admin.firestore.Firestore,
  tenantId: string,
): Promise<ArchiveStats> {
  const stats: ArchiveStats = {
    archivedCount: 0,
    deletedCount: 0,
    errors: [],
  };

  const cutoffDate = new Date();
  cutoffDate.setMonth(cutoffDate.getMonth() - ARCHIVE_THRESHOLD_MONTHS);
  const cutoffISO = cutoffDate.toISOString();

  const hotRef = db.collection('tenants').doc(tenantId).collection(HOT_COLLECTION);
  const archiveRef = db.collection('tenants').doc(tenantId).collection(ARCHIVE_COLLECTION);

  try {
    const oldEntriesQuery = await hotRef.where('serverTimestamp', '<', cutoffISO).limit(500).get();

    if (oldEntriesQuery.empty) {
      console.log(`No entries older than ${cutoffISO} for tenant ${tenantId}`);
      return stats;
    }

    const batch = db.batch();

    for (const entryDoc of oldEntriesQuery.docs) {
      const archiveDocRef = archiveRef.doc(entryDoc.id);

      batch.set(archiveDocRef, {
        ...entryDoc.data(),
        archivedAt: admin.firestore.FieldValue.serverTimestamp(),
        originalId: entryDoc.id,
      });

      batch.delete(entryDoc.ref);

      stats.archivedCount++;
    }

    await batch.commit();

    stats.deletedCount = oldEntriesQuery.size;

    console.log(`Archived ${stats.archivedCount} entries for tenant ${tenantId}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    stats.errors.push(message);
    throw error;
  }

  return stats;
}

export const exportAuditToStorage = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const { tenantId, startDate, endDate, includeArchived } = data;

  if (!tenantId) {
    throw new functions.https.HttpsError('invalid-argument', 'tenantId is required');
  }

  const memberDoc = await admin
    .firestore()
    .collection('tenants')
    .doc(tenantId)
    .collection('members')
    .doc(context.auth.uid)
    .get();

  const memberData = memberDoc.data();

  if (!memberData || (memberData.role !== 'Owner' && memberData.role !== 'SuperAdmin')) {
    throw new functions.https.HttpsError('permission-denied', 'Only owners can export audit logs');
  }

  const db = admin.firestore();
  const entries: admin.firestore.DocumentData[] = [];

  const hotQuery = db.collection('tenants').doc(tenantId).collection(HOT_COLLECTION);

  let queryConstraints: FirebaseFirestore.QueryConstraint[] = [];

  if (startDate) {
    queryConstraints.push(FirebaseFirestore.where('serverTimestamp', '>=', startDate));
  }

  if (endDate) {
    queryConstraints.push(FirebaseFirestore.where('serverTimestamp', '<=', endDate));
  }

  const hotSnapshot = await hotQuery.where(...queryConstraints).get();

  hotSnapshot.forEach((doc) => {
    entries.push({ id: doc.id, ...doc.data() });
  });

  if (includeArchived) {
    const archiveQuery = db.collection('tenants').doc(tenantId).collection(ARCHIVE_COLLECTION);

    const archiveSnapshot = await archiveQuery.where(...queryConstraints).get();

    archiveSnapshot.forEach((doc) => {
      entries.push({ id: doc.id, ...doc.data(), archived: true });
    });
  }

  const csvContent = generateCSV(entries);

  const bucket = admin.storage().bucket();
  const fileName = `audit-exports/${tenantId}/audit-${Date.now()}.csv`;
  const file = bucket.file(fileName);

  await file.save(csvContent, {
    metadata: {
      contentType: 'text/csv',
      metadata: {
        tenantId,
        exportedBy: context.auth.uid,
        exportDate: new Date().toISOString(),
      },
    },
  });

  const [signedUrl] = await file.getSignedUrl({
    action: 'read',
    expires: Date.now() + 60 * 60 * 1000,
  });

  return {
    success: true,
    downloadUrl: signedUrl,
    entryCount: entries.length,
    exportedAt: new Date().toISOString(),
  };
});

function generateCSV(entries: admin.firestore.DocumentData[]): string {
  if (entries.length === 0) {
    return 'id,actorUid,actorRole,actionType,targetType,targetId,reason,serverTimestamp,sourcePlatform\n';
  }

  const headers = [
    'id',
    'actorUid',
    'actorRole',
    'actionType',
    'targetType',
    'targetId',
    'reason',
    'before',
    'after',
    'serverTimestamp',
    'sourcePlatform',
  ];

  const rows = entries.map((entry) => {
    return headers
      .map((header) => {
        const value = entry[header];
        if (value === null || value === undefined) return '';
        if (typeof value === 'object') return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
        return `"${String(value).replace(/"/g, '""')}"`;
      })
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

import { QueryConstraint, Query, where } from 'firebase-admin/firestore';

const FirebaseFirestore = {
  where: (fieldPath: string, opStr: string, value: unknown) => {
    return where(fieldPath, opStr, value);
  },
};

export const getAuditRetentionInfo = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const { tenantId } = data;

  if (!tenantId) {
    throw new functions.https.HttpsError('invalid-argument', 'tenantId is required');
  }

  const memberDoc = await admin
    .firestore()
    .collection('tenants')
    .doc(tenantId)
    .collection('members')
    .doc(context.auth.uid)
    .get();

  const memberData = memberDoc.data();

  if (!memberData || (memberData.role !== 'Owner' && memberData.role !== 'SuperAdmin')) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'Only owners can view retention info',
    );
  }

  const db = admin.firestore();

  const hotSnapshot = await db
    .collection('tenants')
    .doc(tenantId)
    .collection(HOT_COLLECTION)
    .count()
    .get();

  const archiveSnapshot = await db
    .collection('tenants')
    .doc(tenantId)
    .collection(ARCHIVE_COLLECTION)
    .count()
    .get();

  const oldestHotQuery = await db
    .collection('tenants')
    .doc(tenantId)
    .collection(HOT_COLLECTION)
    .orderBy('serverTimestamp', 'asc')
    .limit(1)
    .get();

  const oldestArchiveQuery = await db
    .collection('tenants')
    .doc(tenantId)
    .collection(ARCHIVE_COLLECTION)
    .orderBy('serverTimestamp', 'asc')
    .limit(1)
    .get();

  return {
    hotStorage: {
      count: hotSnapshot.data().count,
      oldestEntry: oldestHotQuery.empty ? null : oldestHotQuery.docs[0].data().serverTimestamp,
      retentionMonths: 12,
    },
    archiveStorage: {
      count: archiveSnapshot.data().count,
      oldestEntry: oldestArchiveQuery.empty
        ? null
        : oldestArchiveQuery.docs[0].data().serverTimestamp,
      maxRetentionMonths: 36,
    },
    totalEntries: hotSnapshot.data().count + archiveSnapshot.data().count,
  };
});
