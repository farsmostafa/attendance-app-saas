import { z } from 'zod';
import {
  RoleEnum,
  MemberStatusEnum,
  EmployeeStatusEnum,
  AttendanceEventTypeEnum,
  RequestTypeEnum,
  RequestStatusEnum,
  RejectionReasonCodeEnum,
} from './enums';
import { TimestampSchema, LocationSchema, DeviceBindingSchema } from './documents';

export const SignInPayloadSchema = z.object({
  idToken: z.string(),
  platform: z.enum(['mobile', 'web']),
  deviceId: z.string().optional(),
  bssid: z
    .string()
    .regex(/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/)
    .optional(),
  location: LocationSchema.optional(),
});
export type SignInPayload = z.infer<typeof SignInPayloadSchema>;

export const SubmitAttendancePayloadSchema = z.object({
  eventType: AttendanceEventTypeEnum,
  employeeId: z.string(),
  shiftId: z.string(),
  branchId: z.string(),
  deviceId: z.string(),
  platform: z.enum(['mobile', 'web']),
  clientTimestamp: TimestampSchema,
  idempotencyKey: z.string(),
  location: LocationSchema.optional(),
  bssid: z.string().optional(),
  isOffline: z.boolean().optional(),
  appCheckToken: z.string().optional(),
});
export type SubmitAttendancePayload = z.infer<typeof SubmitAttendancePayloadSchema>;

export const UpdateEmployeePayloadSchema = z.object({
  status: EmployeeStatusEnum.optional(),
  memberUid: z.string().optional(),
  primaryBranchId: z.string().optional(),
  weeklyOffConfig: z
    .object({
      days: z.array(
        z.enum(['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']),
      ),
    })
    .optional(),
  profilePhotoUrl: z.string().nullable().optional(),
  operationalNotes: z.string().nullable().optional(),
});
export type UpdateEmployeePayload = z.infer<typeof UpdateEmployeePayloadSchema>;

export const CreateBranchPayloadSchema = z.object({
  name: z.string().min(1),
  address: z.string(),
  location: LocationSchema,
  geofenceRadiusMeters: z.number().int().positive(),
  timezone: z.string(),
});
export type CreateBranchPayload = z.infer<typeof CreateBranchPayloadSchema>;

export const UpdateBranchPayloadSchema = z.object({
  name: z.string().min(1).optional(),
  status: z.enum(['active', 'inactive']).optional(),
  address: z.string().optional(),
  location: LocationSchema.optional(),
  geofenceRadiusMeters: z.number().int().positive().optional(),
  timezone: z.string().optional(),
});
export type UpdateBranchPayload = z.infer<typeof UpdateBranchPayloadSchema>;

export const CreateWifiNodePayloadSchema = z.object({
  bssid: z.string().regex(/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/),
  label: z.string().min(1),
});
export type CreateWifiNodePayload = z.infer<typeof CreateWifiNodePayloadSchema>;

export const UpdateMemberRolePayloadSchema = z.object({
  newRole: RoleEnum,
  memberUid: z.string(),
  reason: z.string().optional(),
});
export type UpdateMemberRolePayload = z.infer<typeof UpdateMemberRolePayloadSchema>;

export const UpdateMemberStatusPayloadSchema = z.object({
  newStatus: MemberStatusEnum,
  memberUid: z.string(),
  reason: z.string().optional(),
});
export type UpdateMemberStatusPayload = z.infer<typeof UpdateMemberStatusPayloadSchema>;

export const BindDevicePayloadSchema = z.object({
  employeeId: z.string(),
  deviceId: z.string(),
  currentDevice: DeviceBindingSchema.optional(),
});
export type BindDevicePayload = z.infer<typeof BindDevicePayloadSchema>;

export const UnbindDevicePayloadSchema = z.object({
  employeeId: z.string(),
  reason: z.string(),
});
export type UnbindDevicePayload = z.infer<typeof UnbindDevicePayloadSchema>;

export const CreateRequestPayloadSchema = z.object({
  requestType: RequestTypeEnum,
  employeeId: z.string(),
  reason: z.string().min(1),
  targetSessionId: z.string().optional(),
  requestedDevice: z.object({ newDeviceId: z.string() }).optional(),
  requestedAdjustment: z
    .object({
      requestedCheckInAt: z.string().nullable(),
      requestedCheckOutAt: z.string().nullable(),
    })
    .optional(),
  attachments: z.array(z.string()).default([]),
});
export type CreateRequestPayload = z.infer<typeof CreateRequestPayloadSchema>;

export const UpdateRequestStatusPayloadSchema = z.object({
  requestId: z.string(),
  newStatus: RequestStatusEnum,
  note: z.string(),
});
export type UpdateRequestStatusPayload = z.infer<typeof UpdateRequestStatusPayloadSchema>;

export const RejectAttendancePayloadSchema = z.object({
  sessionId: z.string(),
  reasonCode: RejectionReasonCodeEnum,
  note: z.string().optional(),
});
export type RejectAttendancePayload = z.infer<typeof RejectAttendancePayloadSchema>;

export const UpdatePolicyPayloadSchema = z.object({
  graceMinutesDefault: z.number().int().nonnegative().optional(),
  duplicateWindowMinutes: z.number().int().positive().optional(),
  offlineMaxAgeHours: z.number().int().positive().optional(),
  autoCheckoutAfterMinutes: z.number().int().positive().optional(),
  overtimeRoundingMode: z.enum(['exact_minutes', 'round_up', 'round_down']).optional(),
  mobileVerification: z
    .object({
      requireDevice: z.boolean().optional(),
      requireBssid: z.boolean().optional(),
      requireLocation: z.boolean().optional(),
    })
    .optional(),
  webVerification: z
    .object({
      requireDevice: z.boolean().optional(),
      requireLocation: z.boolean().optional(),
      requireAppCheck: z.boolean().optional(),
    })
    .optional(),
});
export type UpdatePolicyPayload = z.infer<typeof UpdatePolicyPayloadSchema>;

export const CreateHolidayPayloadSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  name: z.string().min(1),
});
export type CreateHolidayPayload = z.infer<typeof CreateHolidayPayloadSchema>;

export const CreateShiftAssignmentPayloadSchema = z.object({
  employeeId: z.string(),
  branchId: z.string(),
  shiftStartAt: TimestampSchema,
  shiftEndAt: TimestampSchema,
  graceMinutes: z.number().int().nonnegative().default(0),
  autoCheckoutAfterMinutes: z.number().int().positive(),
  source: z.enum(['manual_assignment', 'template']).default('manual_assignment'),
});
export type CreateShiftAssignmentPayload = z.infer<typeof CreateShiftAssignmentPayloadSchema>;

export const QueuedAttendanceEventLocalSchema = z.object({
  localId: z.string(),
  eventType: AttendanceEventTypeEnum,
  employeeId: z.string(),
  shiftId: z.string(),
  branchId: z.string(),
  deviceId: z.string(),
  platform: z.enum(['mobile', 'web']),
  clientTimestamp: TimestampSchema,
  idempotencyKey: z.string(),
  location: LocationSchema.optional(),
  bssid: z.string().optional(),
  appCheckToken: z.string().optional(),
  queueState: z.enum(['CapturedLocal', 'PendingVerification', 'Synced', 'Rejected']),
  retryCount: z.number().int().nonnegative(),
  lastRetryAt: TimestampSchema.nullable(),
  errorMessage: z.string().nullable(),
  createdAt: TimestampSchema,
});
export type QueuedAttendanceEventLocal = z.infer<typeof QueuedAttendanceEventLocalSchema>;
