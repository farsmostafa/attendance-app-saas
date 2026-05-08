import { resolveTenantContext, getAuthUserProfile } from './auth';
import { createTenant } from './tenant';
import { bindCurrentDevice } from './device-binding';
import {
  checkAndRecordRateLimit,
  clearRateLimit,
  notifyOnRepeatedFailures,
  invalidateSessionsForDeactivatedEmployee,
  purgeOfflineQueueForDeactivatedEmployee,
  deregisterFCMTokensForUser,
  handleEmployeeDeactivation,
  logRoleChange,
  preserveSessionOnRoleChange,
} from './session-invalidation';
import {
  registerFCMToken,
  deregisterFCMToken,
  saveNotificationPreferences,
  sendNotification,
} from './notifications';
import {
  archiveOldAuditEntries,
  exportAuditToStorage,
  getAuditRetentionInfo,
} from './audit-archive';

export {
  resolveTenantContext,
  getAuthUserProfile,
  createTenant,
  bindCurrentDevice,
  checkAndRecordRateLimit,
  clearRateLimit,
  notifyOnRepeatedFailures,
  invalidateSessionsForDeactivatedEmployee,
  purgeOfflineQueueForDeactivatedEmployee,
  deregisterFCMTokensForUser,
  handleEmployeeDeactivation,
  logRoleChange,
  preserveSessionOnRoleChange,
  registerFCMToken,
  deregisterFCMToken,
  saveNotificationPreferences,
  sendNotification,
  archiveOldAuditEntries,
  exportAuditToStorage,
  getAuditRetentionInfo,
};
