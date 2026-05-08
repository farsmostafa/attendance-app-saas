import { z } from 'zod';

// ============================================================
// Shared Auth Context Types & Guards (Phase 3.1)
// ============================================================

export const AuthContextSchema = z.object({
  uid: z.string(),
  email: z.string().email(),
  tenantId: z.string(),
  role: z.enum(['Owner', 'Manager', 'HR', 'Employee', 'SuperAdmin']),
  employeeId: z.string().nullable(),
  displayName: z.string(),
  status: z.enum(['active', 'inactive', 'suspended']),
  scope: z.object({
    branchIds: z.array(z.string()).default([]),
    departmentIds: z.array(z.string()).default([]),
  }),
});

export type AuthContext = z.infer<typeof AuthContextSchema>;

// ============================================================
// Device Binding Types (Phase 3.1, 3.4)
// ============================================================

export const BindDeviceInputSchema = z.object({
  deviceId: z.string().min(1),
  platform: z.enum(['mobile', 'web']),
});

export type BindDeviceInput = z.infer<typeof BindDeviceInputSchema>;

export const BindDeviceResultSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  wasAlreadyBound: z.boolean(),
  wasPendingReset: z.boolean(),
});

export type BindDeviceResult = z.infer<typeof BindDeviceResultSchema>;

// ============================================================
// Tenant Creation Types (Phase 3.2)
// ============================================================

export const CreateTenantInputSchema = z.object({
  name: z.string().min(1, 'Company name is required'),
  slug: z
    .string()
    .min(2, 'Slug must be at least 2 characters')
    .max(30, 'Slug must be at most 30 characters')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens'),
  defaultLocale: z.enum(['en', 'ar']).default('en'),
  ownerDisplayName: z.string().min(1, 'Your name is required'),
});

export type CreateTenantInput = z.infer<typeof CreateTenantInputSchema>;

export const CreateTenantResultSchema = z.object({
  success: z.boolean(),
  tenantId: z.string(),
  message: z.string(),
});

export type CreateTenantResult = z.infer<typeof CreateTenantResultSchema>;

// ============================================================
// Tenant Context Resolution Types (Phase 3.1)
// ============================================================

export const ResolveTenantContextResultSchema = z.object({
  success: z.boolean(),
  context: AuthContextSchema.nullable(),
  availableTenants: z.array(
    z.object({
      tenantId: z.string(),
      name: z.string(),
      slug: z.string(),
      role: z.enum(['Owner', 'Manager', 'HR', 'Employee', 'SuperAdmin']),
    })
  ),
});

export type ResolveTenantContextResult = z.infer<typeof ResolveTenantContextResultSchema>;

// ============================================================
// Password Reset Types (Phase 3.1)
// ============================================================

export const RequestPasswordResetInputSchema = z.object({
  email: z.string().email('Valid email is required'),
});

export type RequestPasswordResetInput = z.infer<typeof RequestPasswordResetInputSchema>;

// ============================================================
// Rate Limiting Types (Phase 3.1)
// ============================================================

export const RateLimitResultSchema = z.object({
  allowed: z.boolean(),
  remainingAttempts: z.number(),
  retryAfterSeconds: z.number().nullable(),
});

export type RateLimitResult = z.infer<typeof RateLimitResultSchema>;
