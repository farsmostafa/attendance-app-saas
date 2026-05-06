# Attendance SaaS Error Handling & Resilience Strategy

- Date: 2026-05-06
- Status: Approved — Phase 0 deliverable
- Owner: Engineering

---

## 1) Purpose

Define the error taxonomy, client error boundary strategy, retry behavior, graceful degradation patterns, and user-facing messaging for the Attendance SaaS product. This document ensures consistent error handling across all layers and prevents silent failures.

---

## 2) Error Taxonomy

Every error in the system falls into exactly one of these categories:

| Code Prefix | Category | Description | Retry Strategy | User Action |
|---|---|---|---|---|
| `NET_` | Network | Connectivity loss, DNS failure, timeout | Exponential backoff, offline queue | Check connection |
| `AUTH_` | Authentication | Invalid credentials, expired token, revoked session | No retry (except token refresh) | Re-login |
| `VAL_` | Validation | Schema mismatch, missing required field, invalid format | No retry | Fix input |
| `POL_` | Policy | Geofence violation, BSSID mismatch, holiday block, duplicate event | No retry | Submit adjustment request |
| `SVC_` | Server | Internal error, database unavailable, function timeout | Exponential backoff (server only) | Retry later |
| `PERM_` | Permission | Role insufficient, branch scope violation, tenant mismatch | No retry | Contact admin |
| `DEV_` | Device | Permission denied, location unavailable, Wi-Fi info unavailable | No retry | Grant permission / use fallback |

### Error Shape

All errors must conform to this contract:

```ts
interface AppError {
  code: string;           // e.g. "POL_OUTSIDE_GEOFENCE"
  message: string;        // Machine-readable key for i18n lookup
  details?: Record<string, unknown>;  // Context (branchId, distance, etc.)
  retryable: boolean;     // Whether automatic retry makes sense
  userAction: string;     // i18n key for user-facing guidance
  timestamp: number;      // Epoch ms when error was created
}
```

---

## 3) Client Error Boundary Strategy

### 3.1 — Route-Level Error Boundary

Every route group `(auth)`, `(employee)`, `(manager)`, `(hr)`, `(owner)`, `(platform)` wraps its content in a React Error Boundary that:

- Catches unhandled rendering errors
- Displays `OpsNotice` with error state and retry button
- Logs error with timestamp, route name, and user context (redacted)
- Does NOT crash the entire app — only the affected route

### 3.2 — Feature-Level Error Boundary

Each feature screen (Today, Reports, Requests) wraps async data fetches in a try/catch that:

- Maps the caught error to an `AppError` using the taxonomy above
- Displays the appropriate UI state (error banner, full-screen error, toast)
- Offers retry action only if `retryable === true`

### 3.3 — Global Error Handler

A top-level unhandled rejection handler:

- Captures any error that escapes all boundaries
- Logs to console in dev mode
- Displays a generic `OpsNotice` fallback in production
- Does NOT expose stack traces or internal details to users

---

## 4) Retry Strategy

### 4.1 — Network Errors (NET_)

| Error | Retry Policy | Max Attempts | Backoff |
|---|---|---|---|
| `NET_OFFLINE` | Queue locally, retry on connectivity recovery | Unlimited | N/A (queued) |
| `NET_TIMEOUT` | Retry with exponential backoff | 3 | 1s → 4s → 16s |
| `NET_DNS_FAILURE` | Retry with exponential backoff | 3 | 2s → 8s → 32s |
| `NET_TLS_ERROR` | No retry (security issue) | 0 | N/A |

### 4.2 — Server Errors (SVC_)

| Error | Retry Policy | Max Attempts | Backoff |
|---|---|---|---|
| `SVC_INTERNAL_ERROR` | Retry with exponential backoff | 2 | 2s → 8s |
| `SVC_DATABASE_UNAVAILABLE` | Retry with exponential backoff | 3 | 1s → 4s → 16s |
| `SVC_FUNCTION_TIMEOUT` | Retry with exponential backoff | 2 | 5s → 20s |

### 4.3 — Attendance Submission Retry (Offline Queue)

Offline queue entries follow this lifecycle:

1. `CapturedLocal` → event stored locally with timestamp
2. On connectivity recovery → state transitions to `PendingVerification`
3. Retry with exponential backoff: 1s → 4s → 16s → 64s → 256s (max)
4. After max backoff reached → mark as `PendingVerification` and retry on next connectivity event
5. After 24 hours since `clientTimestamp` → purge with reason `OFFLINE_TOO_OLD`
6. Purged events are moved to a `purgedEvents` local collection for user review before deletion

### 4.4 — Non-Retryable Errors

These errors must NEVER be retried automatically:

- All `AUTH_` errors (except automatic token refresh)
- All `VAL_` errors (input must be corrected by user)
- All `POL_` errors (policy violations require human resolution)
- All `PERM_` errors (permission denied)
- All `DEV_` errors (device permission denied)
- `NET_TLS_ERROR` (security issue)

---

## 5) Graceful Degradation Patterns

### 5.1 — Offline Mode

When connectivity is lost:

| Surface | Degradation Behavior |
|---|---|
| Check-in/out | Works via offline queue; shows "Saved locally" badge |
| Today screen | Shows last-known shift data from cache; "Offline" indicator in header |
| Reports | Shows cached data with "Last synced at X" timestamp; filter disabled |
| Requests | Can compose new request locally; queued until connectivity returns |
| Admin CRUD | Blocked with "Connection required" notice |
| Notifications | Queued locally; delivered when connectivity returns |

### 5.2 — Partial Service Degradation

| Scenario | Degradation Behavior |
|---|---|
| Firestore unavailable | Show "Service temporarily unavailable" with retry after 30s |
| Firebase Auth unavailable | Use cached session if valid; block new logins |
| Cloud Functions timeout | Retry up to 2 times; show "Processing is taking longer than expected" |
| Location permission denied | Fall back to manual check-in with "Location not available" warning; event marked `locationMatched: false` |
| Wi-Fi info unavailable (web) | Proceed without BSSID check; web policy uses Device + Location + AppCheck only |

### 5.3 — Data Freshness Indicators

Every screen displaying cached or stale data must show:

- `OpsStatusBadge` with state: `Fresh` (synced < 30s ago), `Stale` (30s–5m), `Outdated` (> 5m)
- Timestamp of last successful sync
- Manual refresh button (pull-to-refresh on mobile, refresh icon on desktop)

---

## 6) Offline Queue Conflict Resolution

### 6.1 — Conflict Scenarios

| Scenario | Resolution |
|---|---|
| Offline check-in arrives after server already has a check-in for same shift | Reject with `DUPLICATE_EVENT` |
| Offline check-out arrives after auto-checkout already generated | Reject with `INVALID_SEQUENCE`; show adjusted session to user |
| Offline event arrives after session was manually adjusted | Reject with `POL_SESSION_ADJUSTED`; prompt user to submit adjustment request instead |
| Multiple offline events from same employee arrive out of order | Server re-orders by `clientTimestamp`; validates sequence after reorder |
| Offline event arrives > 24h after capture | Reject with `OFFLINE_TOO_OLD`; move to purge review |

### 6.2 — Conflict Resolution UI

When a queued event is rejected on sync:

1. Remove from queue
2. Show `OpsNotice` with rejection reason (localized)
3. Offer action based on rejection code:
   - `DUPLICATE_EVENT` → "View your attendance record" link
   - `OFFLINE_TOO_OLD` → "Submit adjustment request" link
   - `POL_SESSION_ADJUSTED` → "View adjusted session" link
   - All others → "Contact HR" link

### 6.3 — Queue Persistence

| Platform | Storage | Durability | Transaction Support |
|---|---|---|---|
| iOS/Android | `expo-sqlite` | Survives app kill, OS restart | Full ACID |
| Web | `AsyncStorage` | Survives browser close, may be cleared by user | None (sequential writes only) |

Web limitations documented in UI: "When using the web version, attendance events saved offline may be lost if the browser cache is cleared before sync."

---

## 7) Silent Failure Detection

### 7.1 — Heartbeat Mechanism

The client emits a silent heartbeat event to Firestore every 60 seconds (when online):

- Path: `/tenants/{tenantId}/members/{uid}/_heartbeats/{timestamp}`
- Auto-deletes after 24 hours (TTL via Firestore TTL policy if available)
- Used to detect:
  - Client connected but not submitting attendance (possible UI bug)
  - Long gaps between heartbeats (possible connectivity issue)

### 7.2 — Alert Thresholds

| Condition | Alert Target |
|---|---|
| Queue size > 10 events for any single employee | HR notification |
| Rejection rate > 5% for any single employee in a day | Manager notification |
| Any employee with 3+ consecutive rejections | Manager notification |
| Any callable returning `SVC_` errors for > 5 minutes | Owner notification |

### 7.3 — Developer Alerting

During development and staging:

- All `AppError` instances logged to console with full context
- React Native Flipper / React DevTools integration for error inspection
- No silent `catch` blocks allowed — every catch must log or re-throw

---

## 8) User-Facing Error Messaging

### 8.1 — Message Hierarchy

| Severity | UI Component | Use Case |
|---|---|---|
| Critical (app-breaking) | Full-screen `OpsNotice` with icon | Network unavailable, auth expired, service down |
| High (action blocked) | Inline error below form or button | Validation failure, policy violation |
| Medium (warning) | Toast notification with auto-dismiss | Session stale, partial data available |
| Low (info) | `OpsStatusBadge` or inline notice | Offline mode active, cached data shown |

### 8.2 — Localization Keys

All error messages use i18n keys following this pattern:

```
errors.{category}.{code}.title    → Short display title
errors.{category}.{code}.message  → Detailed explanation
errors.{category}.{code}.action   → Suggested user action
```

Example:
```
errors.pol.outside_geofence.title  = "Outside Allowed Area"
errors.pol.outside_geofence.message = "You are {distance}m from your branch. Check-in requires being within {radius}m."
errors.pol.outside_geofence.action = "Move closer to your branch and try again"
```

### 8.3 — Error Code Reference Table

| Code | Title (EN) | Title (AR) | Retryable |
|---|---|---|---|
| `NET_OFFLINE` | No internet connection | لا يوجد اتصال بالإنترنت | Yes (queue) |
| `NET_TIMEOUT` | Connection timed out | انتهت مهلة الاتصال | Yes |
| `NET_DNS_FAILURE` | Cannot reach server | لا يمكن الوصول إلى الخادم | Yes |
| `NET_TLS_ERROR` | Secure connection failed | فشل الاتصال الآمن | No |
| `AUTH_INVALID_CREDENTIALS` | Wrong email or password | بريد إلكتروني أو كلمة مرور غير صحيحة | No |
| `AUTH_TOKEN_EXPIRED` | Session expired | انتهت صلاحية الجلسة | Yes (refresh) |
| `AUTH_SESSION_REVOKED` | Session revoked | تم إلغاء الجلسة | No |
| `AUTH_RATE_LIMITED` | Too many attempts | محاولات كثيرة جداً | No |
| `VAL_SCHEMA_MISMATCH` | Invalid data format | تنسيق بيانات غير صالح | No |
| `VAL_MISSING_FIELD` | Required field missing | حقل مطلوب مفقود | No |
| `VAL_INVALID_FORMAT` | Invalid format | تنسيق غير صالح | No |
| `POL_OUTSIDE_GEOFENCE` | Outside allowed area | خارج النطاق المسموح | No |
| `POL_BSSID_NOT_ALLOWED` | Wi-Fi not allowed | شبكة Wi-Fi غير مسموحة | No |
| `POL_HOLIDAY_BLOCKED` | Today is a holiday | اليوم إجازة رسمية | No |
| `POL_DUPLICATE_EVENT` | Event already recorded | الحدث مسجل مسبقاً | No |
| `POL_INVALID_SEQUENCE` | Invalid event sequence | تسلسل أحداث غير صحيح | No |
| `POL_OFFLINE_TOO_OLD` | Event too old | الحدث قديم جداً | No |
| `POL_DEVICE_MISMATCH` | Device not recognized | الجهاز غير مسجل | No |
| `POL_SHIFT_NOT_ASSIGNED` | No shift assigned | لا توجد وردية مخصصة | No |
| `POL_SESSION_ADJUSTED` | Session was adjusted | تم تعديل الجلسة | No |
| `SVC_INTERNAL_ERROR` | Service error | خطأ في الخدمة | Yes |
| `SVC_DATABASE_UNAVAILABLE` | Database unavailable | قاعدة البيانات غير متاحة | Yes |
| `SVC_FUNCTION_TIMEOUT` | Processing timeout | انتهاء مهلة المعالجة | Yes |
| `PERM_INSUFFICIENT_ROLE` | Insufficient permissions | صلاحيات غير كافية | No |
| `PERM_BRANCH_SCOPE_VIOLATION` | Branch access denied | الوصول للفرع مرفوض | No |
| `PERM_TENANT_MISMATCH` | Tenant mismatch | عدم تطابق المؤسسة | No |
| `DEV_LOCATION_DENIED` | Location permission denied | إذن الموقع مرفوض | No |
| `DEV_WIFI_INFO_UNAVAILABLE` | Wi-Fi info unavailable | معلومات Wi-Fi غير متاحة | No |

---

## 9) Error Logging Policy

### 9.1 — What to Log

| Context | Log Level | Includes |
|---|---|---|
| `NET_` errors | Warn | Error code, timestamp, retry attempt number |
| `AUTH_` errors | Warn | Error code, timestamp (no credentials) |
| `VAL_` errors | Debug | Error code, field name, expected vs actual type |
| `POL_` errors | Warn | Error code, employee ID, branch ID, timestamp |
| `SVC_` errors | Error | Error code, function name, duration, retry attempt |
| `PERM_` errors | Warn | Error code, actor role, attempted action |
| `DEV_` errors | Info | Error code, platform, permission type |

### 9.2 — What NOT to Log

- Passwords, tokens, or any credential material
- Raw BSSID values or GPS coordinates
- Employee PII beyond ID
- Full request/response bodies
- Stack traces in production

### 9.3 — Log Retention

- Development: no retention limit
- Staging: 7 days
- Production: 30 days (or aligns with audit retention if integrated)
