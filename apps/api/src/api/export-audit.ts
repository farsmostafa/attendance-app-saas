import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getFirestore } from '../lib/admin';
import {
  requireAuth,
  requireOwnerOrAdmin,
  ApiError,
  setCorsHeaders,
  handleOptions,
} from '../lib/auth';

const ARCHIVE_COLLECTION = 'audit_archive';
const HOT_COLLECTION = 'auditEntries';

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
    const { tenantId, startDate, endDate, includeArchived } = req.body || {};

    if (!tenantId) {
      throw new ApiError('INVALID_ARGUMENT', 'tenantId is required', 400);
    }

    const db = getFirestore();
    const memberDoc = await db
      .collection('tenants')
      .doc(tenantId)
      .collection('members')
      .doc(uid)
      .get();

    const memberData = memberDoc.data();

    if (!memberData || (memberData.role !== 'Owner' && memberData.role !== 'SuperAdmin')) {
      throw new ApiError('PERMISSION_DENIED', 'Only owners can export audit logs', 403);
    }

    const entries: Record<string, unknown>[] = [];
    const hotQuery = db.collection('tenants').doc(tenantId).collection(HOT_COLLECTION);

    let queryConstraints: Parameters<typeof hotQuery.where>[] = [];

    if (startDate) {
      queryConstraints.push(['serverTimestamp', '>=', startDate] as [string, string, unknown]);
    }

    if (endDate) {
      queryConstraints.push(['serverTimestamp', '<=', endDate] as [string, string, unknown]);
    }

    let hotSnapshot;
    if (queryConstraints.length > 0) {
      let query = hotQuery;
      for (const constraint of queryConstraints) {
        query = query.where(constraint[0], constraint[1], constraint[2]);
      }
      hotSnapshot = await query.get();
    } else {
      hotSnapshot = await hotQuery.get();
    }

    hotSnapshot.forEach((doc) => {
      entries.push({ id: doc.id, ...doc.data() });
    });

    if (includeArchived) {
      const archiveQuery = db.collection('tenants').doc(tenantId).collection(ARCHIVE_COLLECTION);
      let archiveSnapshot;

      if (queryConstraints.length > 0) {
        let query = archiveQuery;
        for (const constraint of queryConstraints) {
          query = query.where(constraint[0], constraint[1], constraint[2]);
        }
        archiveSnapshot = await query.get();
      } else {
        archiveSnapshot = await archiveQuery.get();
      }

      archiveSnapshot.forEach((doc) => {
        entries.push({ id: doc.id, ...doc.data(), archived: true });
      });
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

    const csvContent = [headers.join(','), ...rows].join('\n');

    res.status(200).json({
      success: true,
      csv: csvContent,
      entryCount: entries.length,
      exportedAt: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }
    console.error('Error in exportAuditToStorage:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
