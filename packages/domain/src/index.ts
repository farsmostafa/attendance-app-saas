export {
  calculateLateMinutes,
  calculateEarlyLeaveMinutes,
  calculateOvertimeMinutes,
  calculateWorkedMinutes,
  calculateSessionTotals,
  determineSessionStatus,
  determineFinalizationState,
  isAutoCheckoutDue,
} from './calculators';

export type { TimeCalculationResult } from './calculators';

export { verifyDeviceMatch, verifyGeofence, verifyBssid, verifyLocation } from './verifiers';

export type { VerificationResult } from './verifiers';

export {
  verifyAttendanceEvent,
  type VerificationContext,
  type VerificationResult as AttendanceVerificationResult,
} from './attendance-verification';

export {
  canActorPerformAction,
  getRolePermissions,
  getAllPermissions,
  isHigherOrEqualRole,
  ROLE_HIERARCHY,
} from './rbac';

export type { ResourceType, Action } from './rbac';

export {
  isDuplicateEvent,
  isOfflineEventValid,
  isValidEventSequence,
  generateIdempotencyKey,
  isValidBssid,
  isValidEmployeeCode,
  isValidDate,
  isHoliday,
} from './validators';

export type { ValidationResult } from './validators';

export {
  validateTenantSlug,
  isValidEmail,
  isPasswordStrong,
  generateTenantId,
  generateDeviceId,
  canManageRole,
  isEmailUnique,
  rateLimitCheck,
} from './auth-helpers';

export type {
  TenantMembershipCheck,
  DeviceBindingCheck,
  SlugValidationResult,
} from './auth-helpers';

export {
  createRateLimitKey,
  checkRateLimit,
  recordAttempt,
  clearRateLimit,
  getConfig,
  shouldNotifyManager,
  shouldNotifyOwner,
  preserveSessionOwnership,
  needsRoleReevaluation,
} from './rate-limit-helpers';

export type {
  RateLimitConfig,
  RateLimitResult,
  RateLimitEntry,
  RoleChangeContext,
} from './rate-limit-helpers';
