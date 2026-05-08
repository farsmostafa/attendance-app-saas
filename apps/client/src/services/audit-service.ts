import {
  getFirestore,
  collection,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  Timestamp,
  writeBatch,
  doc,
} from 'firebase/firestore';
import { getFirebaseFirestore } from './auth-service';
import type { AuditEntryDoc } from '@attendance/contracts';
import { AuditActionTypeEnum } from '@attendance/contracts';
import type { Role } from '@attendance/contracts';

export interface AuditLogFilter {
  actorUid?: string;
  actionType?: string;
  targetType?: string;
  targetId?: string;
  dateFrom?: string;
  dateTo?: string;
  tenantId: string;
}

export interface AuditEntryDisplay {
  id: string;
  actorUid: string;
  actorRole: Role;
  actionType: string;
  targetType: string;
  targetId: string;
  reason: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  serverTimestamp: string;
  sourcePlatform: 'mobile' | 'web' | 'server';
}

const ARCHIVE_COLLECTION = 'audit_archive';
const HOT_COLLECTION = 'audit_log';

export class AuditService {
  private static instance: AuditService | null = null;
  private db: ReturnType<typeof getFirestore> | null = null;

  private constructor() {}

  static getInstance(): AuditService {
    if (!AuditService.instance) {
      AuditService.instance = new AuditService();
    }
    return AuditService.instance;
  }

  private getDb() {
    if (!this.db) {
      this.db = getFirebaseFirestore();
    }
    return this.db;
  }

  async logAuditEntry(
    tenantId: string,
    entry: Omit<AuditEntryDoc, 'serverTimestamp'>,
  ): Promise<string> {
    const db = this.getDb();

    const fullEntry: Omit<AuditEntryDoc, 'serverTimestamp'> & { serverTimestamp: Timestamp } = {
      ...entry,
      serverTimestamp: Timestamp.now().toDate().toISOString() as unknown as Timestamp,
    };

    const docRef = await addDoc(collection(db, 'tenants', tenantId, HOT_COLLECTION), fullEntry);

    return docRef.id;
  }

  async queryAuditEntries(
    filter: AuditLogFilter,
    options?: { pageSize?: number; pageCursor?: string },
  ): Promise<{ entries: AuditEntryDisplay[]; nextCursor?: string }> {
    const db = this.getDb();
    const pageSize = options?.pageSize ?? 50;

    const entries: AuditEntryDisplay[] = [];

    const hotQuery = this.buildAuditQuery(db, filter, pageSize + 1, options?.pageCursor, false);

    const snapshot = await getDocs(hotQuery);

    let hasMore = false;
    snapshot.forEach((doc, index) => {
      if (index < pageSize) {
        entries.push(this.docToDisplay(doc.id, doc.data()));
      } else {
        hasMore = true;
      }
    });

    if (!hasMore && entries.length < pageSize) {
      const archiveQuery = this.buildAuditQuery(
        db,
        filter,
        pageSize - entries.length + 1,
        undefined,
        true,
      );

      const archiveSnapshot = await getDocs(archiveQuery);
      archiveSnapshot.forEach((doc) => {
        if (entries.length < pageSize) {
          entries.push(this.docToDisplay(doc.id, doc.data(), true));
        } else {
          hasMore = true;
        }
      });
    }

    const nextCursor =
      hasMore && snapshot.docs.length > pageSize ? snapshot.docs[pageSize - 1].id : undefined;

    return {
      entries: entries.sort(
        (a, b) => new Date(b.serverTimestamp).getTime() - new Date(a.serverTimestamp).getTime(),
      ),
      nextCursor,
    };
  }

  private buildAuditQuery(
    db: ReturnType<typeof getFirestore>,
    filter: AuditLogFilter,
    limitCount: number,
    cursor?: string,
    isArchive: boolean,
  ) {
    const collectionPath = isArchive
      ? collection(db, 'tenants', filter.tenantId, ARCHIVE_COLLECTION)
      : collection(db, 'tenants', filter.tenantId, HOT_COLLECTION);

    const constraints: Parameters<typeof query>[number][] = [collectionPath];

    if (filter.actorUid) {
      constraints.push(this.whereF('actorUid', '==', filter.actorUid));
    }

    if (filter.actionType) {
      constraints.push(this.whereF('actionType', '==', filter.actionType));
    }

    if (filter.targetType) {
      constraints.push(this.whereF('targetType', '==', filter.targetType));
    }

    if (filter.targetId) {
      constraints.push(this.whereF('targetId', '==', filter.targetId));
    }

    if (filter.dateFrom || filter.dateTo) {
      const timestampField = 'serverTimestamp';
      if (filter.dateFrom) {
        constraints.push(this.whereF(timestampField, '>=', filter.dateFrom));
      }
      if (filter.dateTo) {
        constraints.push(this.whereF(timestampField, '<=', filter.dateTo));
      }
    }

    constraints.push(orderBy('serverTimestamp', 'desc'));
    constraints.push(limit(limitCount));

    return query(collectionPath, ...constraints.slice(1));
  }

  private whereF(fieldPath: string, opStr: Parameters<typeof where>[1], value: unknown) {
    return where(fieldPath, opStr, value);
  }

  private docToDisplay(
    id: string,
    data: Record<string, unknown>,
    fromArchive = false,
  ): AuditEntryDisplay {
    return {
      id,
      actorUid: String(data.actorUid || ''),
      actorRole: (data.actorRole as Role) || 'Employee',
      actionType: String(data.actionType || ''),
      targetType: String(data.targetType || ''),
      targetId: String(data.targetId || ''),
      reason: data.reason as string | null,
      before: (data.before as Record<string, unknown> | null) ?? null,
      after: (data.after as Record<string, unknown> | null) ?? null,
      serverTimestamp: String(data.serverTimestamp || new Date().toISOString()),
      sourcePlatform: (data.sourcePlatform as 'mobile' | 'web' | 'server') || 'server',
    };
  }

  async getAuditEntryById(tenantId: string, entryId: string): Promise<AuditEntryDisplay | null> {
    const db = this.getDb();

    const hotRef = doc(db, 'tenants', tenantId, HOT_COLLECTION, entryId);
    const { getDoc } = await import('firebase/firestore');
    const hotDoc = await getDoc(hotRef);

    if (hotDoc.exists()) {
      return this.docToDisplay(hotDoc.id, hotDoc.data());
    }

    const archiveRef = doc(db, 'tenants', tenantId, ARCHIVE_COLLECTION, entryId);
    const archiveDoc = await getDoc(archiveRef);

    if (archiveDoc.exists()) {
      return this.docToDisplay(archiveDoc.id, archiveDoc.data(), true);
    }

    return null;
  }

  async archiveOldEntries(tenantId: string, archiveBeforeDate: Date): Promise<number> {
    const db = this.getDb();

    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    if (archiveBeforeDate <= twelveMonthsAgo) {
      console.warn('Archive date must be within 12 months for hot storage');
      return 0;
    }

    const batch = writeBatch(db);
    let archivedCount = 0;

    const sourceRef = collection(db, 'tenants', tenantId, HOT_COLLECTION);
    const archiveRef = collection(db, 'tenants', tenantId, ARCHIVE_COLLECTION);

    const q = query(
      sourceRef,
      where('serverTimestamp', '<', archiveBeforeDate.toISOString()),
      limit(500),
    );

    const snapshot = await getDocs(q);

    snapshot.forEach((doc) => {
      const archiveDocRef = doc(archiveRef);
      batch.set(archiveDocRef, doc.data());
      batch.delete(doc.ref);
      archivedCount++;
    });

    await batch.commit();

    return archivedCount;
  }

  formatActionTypeLabel(actionType: string, t: (key: string) => string): string {
    const keyMap: Record<string, string> = {
      LOGIN_SUCCESS: 'audit.actionTypes.LOGIN_SUCCESS',
      LOGIN_FAILURE: 'audit.actionTypes.LOGIN_FAILURE',
      PASSWORD_RESET: 'audit.actionTypes.PASSWORD_RESET',
      DEVICE_BIND: 'audit.actionTypes.DEVICE_BIND',
      DEVICE_UNBIND: 'audit.actionTypes.DEVICE_UNBIND',
      DEVICE_BIND_REJECTED: 'audit.actionTypes.DEVICE_BIND_REJECTED',
      ATTENDANCE_CHECK_IN: 'audit.actionTypes.ATTENDANCE_CHECK_IN',
      ATTENDANCE_CHECK_OUT: 'audit.actionTypes.ATTENDANCE_CHECK_OUT',
      ATTENDANCE_AUTO_CHECK_OUT: 'audit.actionTypes.ATTENDANCE_AUTO_CHECK_OUT',
      ATTENDANCE_FINALIZED: 'audit.actionTypes.ATTENDANCE_FINALIZED',
      ATTENDANCE_REJECTED: 'audit.actionTypes.ATTENDANCE_REJECTED',
      POLICY_CHANGE: 'audit.actionTypes.POLICY_CHANGE',
      ROLE_CHANGE: 'audit.actionTypes.ROLE_CHANGE',
      BRANCH_CREATE: 'audit.actionTypes.BRANCH_CREATE',
      BRANCH_UPDATE: 'audit.actionTypes.BRANCH_UPDATE',
      BRANCH_GEOFENCE_CHANGE: 'audit.actionTypes.BRANCH_GEOFENCE_CHANGE',
      WIFI_NODE_CREATE: 'audit.actionTypes.WIFI_NODE_CREATE',
      WIFI_NODE_UPDATE: 'audit.actionTypes.WIFI_NODE_UPDATE',
      WIFI_NODE_DISABLE: 'audit.actionTypes.WIFI_NODE_DISABLE',
      REQUEST_SUBMIT: 'audit.actionTypes.REQUEST_SUBMIT',
      REQUEST_APPROVE: 'audit.actionTypes.REQUEST_APPROVE',
      REQUEST_REJECT: 'audit.actionTypes.REQUEST_REJECT',
      OWNER_OVERRIDE_REQUEST_APPROVAL: 'audit.actionTypes.OWNER_OVERRIDE_REQUEST_APPROVAL',
      EMPLOYEE_CREATE: 'audit.actionTypes.EMPLOYEE_CREATE',
      EMPLOYEE_UPDATE: 'audit.actionTypes.EMPLOYEE_UPDATE',
      EMPLOYEE_DEACTIVATE: 'audit.actionTypes.EMPLOYEE_DEACTIVATE',
      HOLIDAY_CREATE: 'audit.actionTypes.HOLIDAY_CREATE',
      HOLIDAY_UPDATE: 'audit.actionTypes.HOLIDAY_UPDATE',
      HOLIDAY_DEACTIVATE: 'audit.actionTypes.HOLIDAY_DEACTIVATE',
      SHIFT_ASSIGN: 'audit.actionTypes.SHIFT_ASSIGN',
      RATE_LIMIT_TRIGGERED: 'audit.actionTypes.RATE_LIMIT_TRIGGERED',
      SESSION_INVALIDATION: 'audit.actionTypes.SESSION_INVALIDATION',
    };

    return keyMap[actionType] ? t(keyMap[actionType]) : actionType;
  }
}

export const auditService = AuditService.getInstance();
