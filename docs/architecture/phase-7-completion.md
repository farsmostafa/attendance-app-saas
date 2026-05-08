## Phase 7 – Notifications, Audit & Hardening

### 7.1 Push Notifications (FCM)

**Files Created:**

| File                                                   | Purpose                                                                           |
| ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `apps/client/src/services/notification-types.ts`       | Type definitions for notification types, payloads, preferences, FCM tokens        |
| `apps/client/src/services/notification-service.ts`     | Native mobile notification service (FCM setup, token management, permission flow) |
| `apps/client/src/services/web-notification-service.ts` | Web notification service (Firebase Messaging for web)                             |
| `apps/client/src/stores/notification-store.ts`         | Zustand store for notifications state, unread count, preferences                  |
| `apps/client/src/i18n/notification-translations.ts`    | i18n translations for notification UI strings (EN/AR)                             |
| `apps/client/app/employee/notifications.tsx`           | In-app notification list with tabs (list/settings), unread badge, mark as read    |
| `apps/client/app/(employee)/_layout.tsx`               | Added notification tab with badge to employee bottom tabs                         |
| `apps/functions/src/notifications.ts`                  | Firebase Cloud Functions for FCM token management, notification triggers          |
| `apps/client/src/i18n.ts`                              | Updated to include notification translations                                      |

**Notification Triggers (Cloud Functions):**

- `notifyAttendanceRejected` - Firestore trigger on attendance_events collection
- `notifyRequestReceived` - Firestore trigger on requests collection
- `notifyRequestDecision` - Firestore trigger on requests (approve/reject)
- `notifyAutoCheckout` - Firestore trigger for AUTO_CHECK_OUT events
- `notifyHolidayDeclared` - Firestore trigger on holidays collection

### 7.2 Audit Trail Viewer

**Files Created/Updated:**

| File                                            | Purpose                                                                |
| ----------------------------------------------- | ---------------------------------------------------------------------- |
| `apps/client/src/services/audit-service.ts`     | Audit service with hot/archive query, filtering, pagination            |
| `apps/client/app/(owner)/audit.tsx`             | Full audit UI with DataTable, filters modal, detail view modal         |
| `apps/functions/src/audit-archive.ts`           | Scheduled function for 36-month retention, CSV export to Cloud Storage |
| `docs/architecture/audit-retention-strategy.md` | Documentation for hot/archive storage strategy                         |

**Features:**

- `/owner/audit` - Owner-only filterable audit log
- Hot storage: 12 months direct Firestore queries
- Archive storage: additional 24 months (auto-archived daily)
- Immutable entries (append-only, no edit/delete UI)
- Filters: actor, action type, target type, date range
- Detail view: before/after values, reason, timestamp, platform

### 7.3 Rate Limiting Enforcement

**Files Created:**

| File                                        | Purpose                                                                |
| ------------------------------------------- | ---------------------------------------------------------------------- |
| `apps/functions/src/rate-limit.ts`          | Server-side rate limiter (password reset, login, attendance, requests) |
| `packages/domain/src/rate-limit-helpers.ts` | Client-side rate limit helpers and notification thresholds             |
| `apps/client/src/stores/session-store.ts`   | Session store with role reevaluation logic                             |

**Rate Limit Configs:**

- Password reset: 3 attempts/hour, 1hr block
- Login failed: 5 attempts/15min, 15min block
- Attendance submit: 10 attempts/min, 1min block
- Request submit: 20 attempts/hour, 30min block

**Notification Triggers:**

- Manager notified after 3 failed login attempts for scoped employees
- Owner notified after 3 failed attempts tenant-wide

### 7.4 Session Invalidation & Role Change Logic

**Files Created:**

| File                                         | Purpose                                                        |
| -------------------------------------------- | -------------------------------------------------------------- |
| `apps/functions/src/session-invalidation.ts` | Session invalidation, offline queue purge, FCM deregistration  |
| `apps/client/src/stores/session-store.ts`    | Client session state, role reevaluation, invalidation handling |

**Firestore Triggers:**

- `onEmployeeDeactivated` - Triggered on member status change
- `onMemberRoleChanged` - Triggered on member role change

**Deactivated User Handling:**

- Active attendance session auto-checked-out
- Queued offline events purged
- FCM tokens deregistered
- Audit entry created (SESSION_INVALIDATION)

**Role Change Handling:**

- Employee promoted to Manager during active shift → session ownership preserved
- Role guard re-evaluated on next page navigation
- Audit entry created for role change

---

## Summary of All Files Created

### Client (apps/client)

| File                                       | Purpose                                        |
| ------------------------------------------ | ---------------------------------------------- |
| `src/services/notification-types.ts`       | Type definitions for notifications             |
| `src/services/notification-service.ts`     | Native mobile FCM notification service         |
| `src/services/web-notification-service.ts` | Web platform notification service              |
| `src/services/audit-service.ts`            | Audit trail querying and formatting            |
| `src/stores/notification-store.ts`         | Zustand store for notification state           |
| `src/stores/session-store.ts`              | Session management and role reevaluation       |
| `src/i18n/notification-translations.ts`    | EN/AR translations for notifications and audit |
| `app/employee/notifications.tsx`           | Notification list and settings screen          |
| `app/(employee)/_layout.tsx`               | Updated with notifications tab badge           |
| `app/(owner)/audit.tsx`                    | Comprehensive audit trail UI with filters      |

### Functions (apps/functions)

| File                          | Purpose                                            |
| ----------------------------- | -------------------------------------------------- |
| `src/notifications.ts`        | FCM token registration, notification triggers      |
| `src/rate-limit.ts`           | Server-side rate limiting and failure notification |
| `src/session-invalidation.ts` | Employee deactivation and role change handlers     |
| `src/audit-archive.ts`        | 36-month retention, CSV export, storage management |

### Domain (packages/domain)

| File                        | Purpose                                                            |
| --------------------------- | ------------------------------------------------------------------ |
| `src/rate-limit-helpers.ts` | Rate limit helpers, notification thresholds, role change utilities |

### Documentation

| File                                            | Purpose                                      |
| ----------------------------------------------- | -------------------------------------------- |
| `docs/architecture/audit-retention-strategy.md` | Audit trail 36-month retention documentation |
