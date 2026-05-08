import type { Role } from '@attendance/contracts';

export interface TenantMembershipCheck {
  isMember: boolean;
  role: Role | null;
  tenantId: string | null;
}

export interface DeviceBindingCheck {
  isBound: boolean;
  deviceId: string | null;
  boundAt: string | null;
  status: 'bound' | 'pending_reset' | null;
}

export interface SlugValidationResult {
  isValid: boolean;
  reason: string | null;
}

export function validateTenantSlug(slug: string): SlugValidationResult {
  if (!slug || slug.length < 2) {
    return { isValid: false, reason: 'Slug must be at least 2 characters' };
  }

  if (slug.length > 30) {
    return { isValid: false, reason: 'Slug must be at most 30 characters' };
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return { isValid: false, reason: 'Slug must be lowercase alphanumeric with hyphens only' };
  }

  return { isValid: true, reason: null };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isPasswordStrong(password: string): { valid: boolean; reasons: string[] } {
  const reasons: string[] = [];

  if (password.length < 8) {
    reasons.push('Password must be at least 8 characters');
  }

  if (!/[A-Z]/.test(password)) {
    reasons.push('Password must contain at least one uppercase letter');
  }

  if (!/[a-z]/.test(password)) {
    reasons.push('Password must contain at least one lowercase letter');
  }

  if (!/[0-9]/.test(password)) {
    reasons.push('Password must contain at least one number');
  }

  return {
    valid: reasons.length === 0,
    reasons,
  };
}

export function generateTenantId(): string {
  return `tenant-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function generateDeviceId(platform: 'android' | 'ios' | 'web'): string {
  const prefix = platform === 'web' ? 'web' : platform === 'android' ? 'android' : 'ios';
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const ROLE_PRIORITY: Record<Role, number> = {
  Employee: 1,
  HR: 2,
  Manager: 3,
  Owner: 4,
  SuperAdmin: 5,
};

export function canManageRole(managerRole: Role, targetRole: Role): boolean {
  return ROLE_PRIORITY[managerRole] > ROLE_PRIORITY[targetRole];
}

export function isEmailUnique(
  email: string,
  existingEmails: string[],
): boolean {
  const normalized = email.toLowerCase().trim();
  return !existingEmails.some((e) => e.toLowerCase().trim() === normalized);
}

export function rateLimitCheck(
  attempts: number,
  maxAttempts: number,
  windowStart: Date,
  windowMinutes: number,
): { allowed: boolean; remainingAttempts: number; retryAfterSeconds: number | null } {
  const now = new Date();
  const windowEnd = new Date(windowStart.getTime() + windowMinutes * 60 * 1000);

  if (now >= windowEnd) {
    return { allowed: true, remainingAttempts: maxAttempts - 1, retryAfterSeconds: null };
  }

  if (attempts >= maxAttempts) {
    const retryAfterSeconds = Math.ceil((windowEnd.getTime() - now.getTime()) / 1000);
    return { allowed: false, remainingAttempts: 0, retryAfterSeconds };
  }

  return { allowed: true, remainingAttempts: maxAttempts - attempts - 1, retryAfterSeconds: null };
}
