import { z } from 'zod';
import {
  RoleEnum,
  MemberStatusEnum,
  EmployeeStatusEnum,
  AttendanceEventTypeEnum,
  VerificationStateEnum,
  AttendanceSessionStatusEnum,
  FinalizationStateEnum,
  RequestTypeEnum,
  RequestStatusEnum,
  AuditActionTypeEnum,
  RejectionReasonCodeEnum,
} from './enums';

export const TimestampSchema = z.string().datetime({ offset: true });
export type Timestamp = z.infer<typeof TimestampSchema>;

export const LocationSchema = z.object({
  lat: z.number(),
  lng: z.number(),
});
export type Location = z.infer<typeof LocationSchema>;

export const TenantDocSchema = z.object({
  tenantId: z.string(),
  name: z.string().min(1),
  slug: z.string().min(1),
  status: z.enum(['active', 'suspended', 'inactive']),
  defaultLocale: z.enum(['en', 'ar']),
  ownerMemberUid: z.string(),
  createdAt: TimestampSchema,
  createdBy: z.string(),
});
export type TenantDoc = z.infer<typeof TenantDocSchema>;

export const MemberScopeSchema = z.object({
  branchIds: z.array(z.string()).default([]),
  departmentIds: z.array(z.string()).default([]),
});
export type MemberScope = z.infer<typeof MemberScopeSchema>;

export const MemberDocSchema = z.object({
  uid: z.string(),
  role: RoleEnum,
  status: MemberStatusEnum,
  employeeId: z.string().nullable(),
  displayName: z.string(),
  email: z.string().email(),
  scope: MemberScopeSchema,
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});
export type MemberDoc = z.infer<typeof MemberDocSchema>;

export const BranchDocSchema = z.object({
  name: z.string().min(1),
  status: z.enum(['active', 'inactive']),
  address: z.string(),
  location: LocationSchema,
  geofenceRadiusMeters: z.number().int().positive(),
  timezone: z.string(),
  policyOverrides: z.record(z.string(), z.unknown()).nullable(),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});
export type BranchDoc = z.infer<typeof BranchDocSchema>;

export const WifiNodeDocSchema = z.object({
  bssid: z.string().regex(/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/),
  label: z.string().min(1),
  status: z.enum(['active', 'inactive']),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});
export type WifiNodeDoc = z.infer<typeof WifiNodeDocSchema>;

export const WeeklyOffConfigSchema = z.object({
  days: z.array(z.enum([
    'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',
  ])),
});
export type WeeklyOffConfig = z.infer<typeof WeeklyOffConfigSchema>;

export const DeviceBindingSchema = z.object({
  deviceId: z.string(),
  boundAt: TimestampSchema,
  boundBy: z.string(),
  status: z.enum(['bound', 'pending_reset']),
});
export type DeviceBinding = z.infer<typeof DeviceBindingSchema>;

export const EmployeeDocSchema = z.object({
  employeeCode: z.string().min(1),
  fullName: z.string().min(1),
  status: EmployeeStatusEnum,
  memberUid: z.string(),
  primaryBranchId: z.string(),
  weeklyOffConfig: WeeklyOffConfigSchema,
  profilePhotoUrl: z.string().nullable(),
  operationalNotes: z.string().nullable(),
  currentDevice: DeviceBindingSchema.nullable(),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});
export type EmployeeDoc = z.infer<typeof EmployeeDocSchema>;

export const AssignedShiftDocSchema = z.object({
  employeeId: z.string(),
  branchId: z.string(),
  shiftStartAt: TimestampSchema,
  shiftEndAt: TimestampSchema,
  graceMinutes: z.number().int().nonnegative(),
  autoCheckoutAfterMinutes: z.number().int().positive(),
  status: z.enum(['scheduled', 'completed', 'cancelled']),
  source: z.enum(['manual_assignment', 'template']),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});
export type AssignedShiftDoc = z.infer<typeof AssignedShiftDocSchema>;

export const VerificationSnapshotSchema = z.object({
  deviceMatched: z.boolean(),
  locationMatched: z.boolean(),
  wifiMatched: z.boolean().nullable(),
  appCheckPassed: z.boolean().nullable(),
});
export type VerificationSnapshot = z.infer<typeof VerificationSnapshotSchema>;

export const AdjustmentPayloadSchema = z.object({
  requestedCheckInAt: z.string().nullable(),
  requestedCheckOutAt: z.string().nullable(),
});
export type AdjustmentPayload = z.infer<typeof AdjustmentPayloadSchema>;

export const AttendanceEventDocSchema = z.object({
  eventId: z.string(),
  eventType: AttendanceEventTypeEnum,
  employeeId: z.string(),
  shiftId: z.string(),
  branchId: z.string(),
  deviceId: z.string(),
  platform: z.enum(['mobile', 'web']),
  clientTimestamp: TimestampSchema,
  serverReceivedAt: TimestampSchema,
  verificationState: VerificationStateEnum,
  verificationSnapshot: VerificationSnapshotSchema,
  reasonCode: RejectionReasonCodeEnum.nullable(),
  idempotencyKey: z.string(),
  adjustmentRequestId: z.string().nullable(),
  adjustmentPayload: AdjustmentPayloadSchema.nullable(),
});
export type AttendanceEventDoc = z.infer<typeof AttendanceEventDocSchema>;

export const AttendanceSessionDocSchema = z.object({
  employeeId: z.string(),
  shiftId: z.string(),
  branchId: z.string(),
  status: AttendanceSessionStatusEnum,
  checkInAt: TimestampSchema.nullable(),
  checkOutAt: TimestampSchema.nullable(),
  lastVerifiedPresenceAt: TimestampSchema.nullable(),
  lateMinutes: z.number().int().nonnegative(),
  earlyLeaveMinutes: z.number().int().nonnegative(),
  overtimeMinutes: z.number().int().nonnegative(),
  workedMinutes: z.number().int().nonnegative(),
  finalizationState: FinalizationStateEnum,
  lastEventId: z.string(),
  rejectionReasonCode: RejectionReasonCodeEnum.nullable(),
  adjustedFromSessionId: z.string().nullable(),
  updatedAt: TimestampSchema,
});
export type AttendanceSessionDoc = z.infer<typeof AttendanceSessionDocSchema>;

export const RequestDeviceSchema = z.object({
  newDeviceId: z.string(),
});
export type RequestDevice = z.infer<typeof RequestDeviceSchema>;

export const RequestDocSchema = z.object({
  requestType: RequestTypeEnum,
  employeeId: z.string(),
  submittedByUid: z.string(),
  status: RequestStatusEnum,
  currentApproverRole: z.enum(['ManagerOrHR', 'Owner']),
  reason: z.string().min(1),
  attachments: z.array(z.string()).default([]),
  targetSessionId: z.string().nullable(),
  requestedDevice: RequestDeviceSchema.nullable(),
  requestedAdjustment: AdjustmentPayloadSchema.nullable(),
  finalDecisionAt: TimestampSchema.nullable(),
  finalDecisionBy: z.string().nullable(),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});
export type RequestDoc = z.infer<typeof RequestDocSchema>;

export const RequestTimelineEntrySchema = z.object({
  type: z.enum(['submitted', 'approved', 'rejected', 'owner_override', 'escalated']),
  actorUid: z.string(),
  actorRole: RoleEnum,
  note: z.string(),
  createdAt: TimestampSchema,
});
export type RequestTimelineEntryDoc = z.infer<typeof RequestTimelineEntrySchema>;

export const AttendancePolicyDocSchema = z.object({
  graceMinutesDefault: z.number().int().nonnegative(),
  duplicateWindowMinutes: z.number().int().positive(),
  offlineMaxAgeHours: z.number().int().positive(),
  autoCheckoutAfterMinutes: z.number().int().positive(),
  overtimeRoundingMode: z.enum(['exact_minutes', 'round_up', 'round_down']),
  invalidSequenceHandling: z.enum(['reject_immediately']),
  mobileVerification: z.object({
    requireDevice: z.boolean(),
    requireBssid: z.boolean(),
    requireLocation: z.boolean(),
  }),
  webVerification: z.object({
    requireDevice: z.boolean(),
    requireLocation: z.boolean(),
    requireAppCheck: z.boolean(),
  }),
  updatedAt: TimestampSchema,
  updatedBy: z.string(),
});
export type AttendancePolicyDoc = z.infer<typeof AttendancePolicyDocSchema>;

export const HolidayDocSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  name: z.string().min(1),
  status: z.enum(['active', 'inactive']),
  createdBy: z.string(),
  createdAt: TimestampSchema,
});
export type HolidayDoc = z.infer<typeof HolidayDocSchema>;

export const AuditEntrySchema = z.object({
  actorUid: z.string(),
  actorRole: RoleEnum,
  actionType: AuditActionTypeEnum,
  targetType: z.string(),
  targetId: z.string(),
  reason: z.string().nullable(),
  before: z.record(z.string(), z.unknown()).nullable(),
  after: z.record(z.string(), z.unknown()).nullable(),
  serverTimestamp: TimestampSchema,
  sourcePlatform: z.enum(['mobile', 'web', 'server']),
});
export type AuditEntryDoc = z.infer<typeof AuditEntrySchema>;
