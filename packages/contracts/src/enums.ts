import { z } from 'zod';

export const RoleEnum = z.enum(['Owner', 'Manager', 'HR', 'Employee', 'SuperAdmin']);
export type Role = z.infer<typeof RoleEnum>;

export const MemberStatusEnum = z.enum(['active', 'inactive', 'suspended']);
export type MemberStatus = z.infer<typeof MemberStatusEnum>;

export const EmployeeStatusEnum = z.enum(['active', 'inactive', 'terminated']);
export type EmployeeStatus = z.infer<typeof EmployeeStatusEnum>;

export const AttendanceEventTypeEnum = z.enum([
  'CHECK_IN',
  'CHECK_OUT',
  'AUTO_CHECK_OUT',
  'MANUAL_ADJUSTMENT_APPLIED',
]);
export type AttendanceEventType = z.infer<typeof AttendanceEventTypeEnum>;

export const VerificationStateEnum = z.enum([
  'CapturedLocal',
  'PendingVerification',
  'Final',
  'Rejected',
  'Adjusted',
]);
export type VerificationState = z.infer<typeof VerificationStateEnum>;

export const AttendanceSessionStatusEnum = z.enum(['open', 'closed']);
export type AttendanceSessionStatus = z.infer<typeof AttendanceSessionStatusEnum>;

export const FinalizationStateEnum = z.enum([
  'PendingVerification',
  'Final',
  'Rejected',
  'Adjusted',
]);
export type FinalizationState = z.infer<typeof FinalizationStateEnum>;

export const RequestTypeEnum = z.enum(['DEVICE_CHANGE', 'ATTENDANCE_ADJUSTMENT']);
export type RequestType = z.infer<typeof RequestTypeEnum>;

export const RequestStatusEnum = z.enum([
  'pending_manager_or_hr',
  'approved',
  'rejected',
  'pending_owner_review',
  'owner_overridden',
]);
export type RequestStatus = z.infer<typeof RequestStatusEnum>;

export const AuditActionTypeEnum = z.enum([
  'LOGIN_SUCCESS',
  'LOGIN_FAILURE',
  'PASSWORD_RESET',
  'DEVICE_BIND',
  'DEVICE_UNBIND',
  'DEVICE_BIND_REJECTED',
  'ATTENDANCE_CHECK_IN',
  'ATTENDANCE_CHECK_OUT',
  'ATTENDANCE_AUTO_CHECK_OUT',
  'ATTENDANCE_FINALIZED',
  'ATTENDANCE_REJECTED',
  'POLICY_CHANGE',
  'ROLE_CHANGE',
  'BRANCH_CREATE',
  'BRANCH_UPDATE',
  'BRANCH_GEOFENCE_CHANGE',
  'WIFI_NODE_CREATE',
  'WIFI_NODE_UPDATE',
  'WIFI_NODE_DISABLE',
  'REQUEST_SUBMIT',
  'REQUEST_APPROVE',
  'REQUEST_REJECT',
  'OWNER_OVERRIDE_REQUEST_APPROVAL',
  'EMPLOYEE_CREATE',
  'EMPLOYEE_UPDATE',
  'EMPLOYEE_DEACTIVATE',
  'HOLIDAY_CREATE',
  'HOLIDAY_UPDATE',
  'HOLIDAY_DEACTIVATE',
  'SHIFT_ASSIGN',
  'RATE_LIMIT_TRIGGERED',
  'SESSION_INVALIDATION',
]);
export type AuditActionType = z.infer<typeof AuditActionTypeEnum>;

export const RejectionReasonCodeEnum = z.enum([
  'DEVICE_MISMATCH',
  'OUTSIDE_GEOFENCE',
  'BSSID_NOT_ALLOWED',
  'SHIFT_NOT_ASSIGNED',
  'DUPLICATE_EVENT',
  'OFFLINE_TOO_OLD',
  'INVALID_SEQUENCE',
  'POLICY_VIOLATION_OTHER',
  'HOLIDAY_BLOCKED',
]);
export type RejectionReasonCode = z.infer<typeof RejectionReasonCodeEnum>;
