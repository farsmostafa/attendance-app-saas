import { getFirestore } from './admin';
import type { AuditActionType, Role } from '@attendance/contracts';

export interface AuditEntryInput {
  actorUid: string;
  actorRole: Role;
  actionType: AuditActionType;
  targetType: string;
  targetId: string;
  reason?: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  sourcePlatform: 'mobile' | 'web' | 'server';
}

export async function writeAuditEntry(
  tenantId: string,
  entry: AuditEntryInput,
): Promise<void> {
  const db = getFirestore();
  const auditRef = db.collection('tenants').doc(tenantId).collection('auditEntries').doc();

  await auditRef.set({
    ...entry,
    serverTimestamp: new Date().toISOString(),
  });
}
