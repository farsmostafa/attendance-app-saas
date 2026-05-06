# Attendance SaaS Rate Limiting & Abuse Prevention Spec

- Date: 2026-05-06
- Status: Approved — Phase 0 deliverable
- Owner: Engineering / Security

---

## 1) Purpose

Define rate limiting thresholds, abuse detection patterns, lock policies, and escalation procedures for the Attendance SaaS product. This document protects against brute-force attacks, replay attacks, GPS/Wi-Fi spoofing, and attendance fraud.

---

## 2) Rate Limiting Configuration

### 2.1 — Per-Endpoint Limits

All rate limits are enforced server-side in the Cloud Function callable layer.

| Endpoint | Scope | Limit | Window | Action on Exceed |
|---|---|---|---|---|
| Password reset | Per email | 3 requests | 1 hour | Block for remainder of window; notify user |
| Login attempt | Per email | 5 failed attempts | 15 minutes | Block for 15 minutes; notify Manager if scoped employee |
| Attendance submit | Per employee | 10 events | 1 minute | Block for 5 minutes; audit-log the block |
| Request submit | Per employee | 5 requests | 1 hour | Block for 1 hour; notify HR |
| Device bind | Per tenant | 10 binds | 1 hour | Block for 1 hour; notify Owner |
| Branch CRUD | Per tenant | 20 mutations | 5 minutes | Block for 10 minutes |
| Employee CRUD | Per tenant | 50 mutations | 5 minutes | Block for 10 minutes |

### 2.2 — Implementation Strategy

Since the project uses Firebase (no native rate limiter), implement a **token bucket** pattern using Firestore counters:

```
/tenants/{tenantId}/_rateLimits/{limitKey}
{
  "count": 5,
  "windowStart": "2026-05-06T10:00:00.000Z",
  "windowMs": 3600000,
  "limit": 10
}
```

Algorithm:
1. On each request, read the rate limit document
2. If `now - windowStart > windowMs`: reset counter to 0, update `windowStart`
3. If `count >= limit`: reject with `AUTH_RATE_LIMITED`
4. Increment `count` atomically (using Firestore transaction)
5. Proceed with request

### 2.3 — Rate Limit Key Format

| Endpoint | Key Format | Example |
|---|---|---|
| Password reset | `pwd_reset:{emailHash}` | `pwd_reset:a3f2b1c` (SHA-256 hash of email, first 8 chars) |
| Login attempt | `login_fail:{emailHash}` | `login_fail:a3f2b1c` |
| Attendance submit | `att_submit:{employeeId}` | `att_submit:emp_001` |
| Request submit | `req_submit:{employeeId}` | `req_submit:emp_001` |
| Device bind | `device_bind:{tenantId}` | `device_bind:tenant_abc` |
| Branch CRUD | `branch_mut:{tenantId}` | `branch_mut:tenant_abc` |
| Employee CRUD | `emp_mut:{tenantId}` | `emp_mut:tenant_abc` |

Using a hash of email for auth endpoints prevents email enumeration through rate limit error responses.

---

## 3 — Replay Attack Prevention

### 3.1 — Idempotency Key Enforcement

Every attendance event submission must carry an `idempotencyKey`:

```
idempotencyKey = "{employeeId}_{shiftId}_{eventType}_{capturedTimestamp}"
```

Server-side:
1. Check if an event with this `idempotencyKey` already exists
2. If yes → return the existing event's result (idempotent replay)
3. If no → proceed with validation and creation

### 3.2 — Nonce for Non-Idempotent Endpoints

For endpoints that are NOT idempotent (login, password reset), use a time-window-based approach:

- Each request includes a `requestTimestamp`
- Server rejects requests with `requestTimestamp` older than 5 minutes
- This prevents replay of captured request payloads

### 3.3 — Device-Bound Request Signing

For native mobile attendance submissions:
- The device ID is included in every request
- Server validates that the device ID matches the employee's bound device
- Mismatch → `DEVICE_MISMATCH` rejection

---

## 4 — Abuse Signal Detection

### 4.1 — GPS Spoof Detection

| Signal | Detection Method | Severity |
|---|---|---|
| Mock location enabled (Android) | Check `isFromMockProvider` flag from device location API | **Block** |
| Impossible speed between consecutive events | Calculate distance / time between last and current check-in. If speed > 200 km/h → flag | **Warn** |
| GPS coordinates exactly match branch center (0m distance) | Distance to branch center = 0 with radius > 50m | **Warn** |
| GPS coordinates jump > 1km between consecutive events in < 1 minute | Compare last event location with current | **Block** |
| Altitude anomaly | Altitude differs from branch altitude by > 500m | **Warn** |

#### 4.1.1 — Impossible Speed Calculation

```ts
function checkImpossibleSpeed(
  lastLat: number, lastLng: number, lastTime: Date,
  currLat: number, currLng: number, currTime: Date
): boolean {
  const distanceMeters = haversineDistance(lastLat, lastLng, currLat, currLng);
  const elapsedSeconds = (currTime.getTime() - lastTime.getTime()) / 1000;
  if (elapsedSeconds <= 0) return true; // Same time or reversed
  const speedKmh = (distanceMeters / elapsedSeconds) * 3.6;
  return speedKmh > 200; // 200 km/h threshold
}
```

### 4.2 — BSSID Spoof Detection

| Signal | Detection Method | Severity |
|---|---|---|
| BSSID format invalid | BSSID does not match pattern `XX:XX:XX:XX:XX:XX` | **Block** |
| BSSID is all zeros or all F's | `00:00:00:00:00:00` or `FF:FF:FF:FF:FF:FF` | **Block** |
| Same BSSID reported from geographically distant branches | Two branches 50km+ apart report same BSSID | **Warn** |
| MAC randomization detected (iOS 14+, Android 10+) | BSSID does not match any known router for this branch | **Warn** |

#### 4.2.1 — MAC Randomization Handling

iOS 14+ and Android 10+ use randomized MAC addresses when connecting to Wi-Fi networks:

- **Phase 1 approach:** Accept the randomized MAC as the BSSID. Admins should capture the BSSID while the employee device is connected (using the assisted capture flow).
- **Phase 2 enhancement:** Use BSSID + SSID + signal strength as a composite identifier to reduce spoof risk.
- **Mitigation:** The BSSID check is one of THREE verification signals (Device + BSSID + Location on mobile). A spoofed BSSID alone does not allow fraud if geofence and device binding also pass.

### 4.3 — Repeated Policy Violation Pattern

| Pattern | Detection | Action |
|---|---|---|
| 3+ consecutive attendance rejections for same employee | Count rejections in last 24 hours | Notify Manager; block further submissions for 30 minutes |
| 5+ attendance rejections for same employee in a week | Count rejections in last 7 days | Notify HR; flag for review |
| 10+ attendance rejections tenant-wide in an hour | Count rejections across all employees | Notify Owner; possible system issue (geofence misconfigured, policy change) |
| Same rejection reason for 3+ different employees at same branch | Group by branch + reason code | Notify Owner; possible branch configuration issue |

---

## 5 — Lock Policies

### 5.1 — Account Lock (Login Failures)

After 5 consecutive failed login attempts for the same email:

1. Account is locked for 15 minutes
2. Subsequent login attempts return `AUTH_RATE_LIMITED` immediately
3. Manager is notified (if the email belongs to a scoped employee)
4. After 15 minutes: lock is cleared, counter resets
5. If 5 more failures after unlock: lock for 1 hour
6. If 5 more failures after that: lock for 24 hours, Owner must manually unlock

### 5.2 — Submission Lock (Attendance Abuse)

After 3 consecutive attendance rejections for the same employee:

1. Employee cannot submit attendance events for 30 minutes
2. `OpsNotice` displayed: "Too many failed attempts. Please contact your manager."
3. Manager receives notification with employee name and rejection reasons
4. After 30 minutes: lock is cleared
5. If pattern repeats within 24 hours: escalate to HR review

### 5.3 — Tenant-Wide Lock (System Abuse)

If the system detects a tenant-wide anomaly (10+ rejections in 1 hour across all employees):

1. All attendance submissions for the tenant are temporarily blocked (5-minute cooldown)
2. Owner receives urgent notification
3. Notification includes: rejection breakdown by reason code, affected branches, timestamps
4. After 5 minutes: submissions resume
5. If anomaly persists: block for 30 minutes, require Owner acknowledgment to resume

---

## 6 — Notification Escalation

### 6.1 — Escalation Matrix

| Trigger | First Notification | Escalation (if unresolved) |
|---|---|---|
| 3 failed logins (employee) | Manager | HR after 3 attempts in 24h |
| 5 failed logins (employee, locked) | Manager + HR | Owner after 1 hour lock |
| 3 consecutive attendance rejections | Manager | HR after 24h |
| Tenant-wide anomaly (10+ rejections/hour) | Owner | — |
| Rate limit exceeded (attendance) | Manager | HR after 3 blocks in 24h |
| GPS spoof detected | Manager | HR immediately |
| Mock location detected | Manager | HR immediately |
| Device bind rate exceeded | Owner | — |

### 6.2 — Notification Content

Each notification must include:

```
{
  "type": "rate_limit_alert",
  "targetType": "employee" | "tenant",
  "targetId": "emp_001" | "tenant_abc",
  "reason": "3 consecutive attendance rejections",
  "details": {
    "rejectionCodes": ["OUTSIDE_GEOFENCE", "BSSID_NOT_ALLOWED"],
    "timestamps": ["2026-05-06T09:00:00Z", "2026-05-06T09:05:00Z", "2026-05-06T09:10:00Z"],
    "branchId": "branch_001"
  },
  "lockDuration": "30 minutes",
  "actionRequired": "Review employee location and branch configuration"
}
```

---

## 7 — Abuse Prevention for Attendance-Specific Attacks

### 7.1 — "Check-in from Home" Prevention

The multi-signal verification model prevents this:

| Signal | Mobile | Web |
|---|---|---|
| Device binding | Required | Required |
| BSSID check | Required | Not available (falls back to App Check) |
| Geofence check | Required | Required |
| App Check | Deferred | Deferred |

An attacker would need to simultaneously:
1. Use the bound device
2. Be within the geofence radius
3. Connect to the allowed Wi-Fi (mobile only)

### 7.2 — "Buddy Punching" Prevention

- One-device binding per employee prevents credential sharing
- Device uniqueness enforced server-side (tenant-scoped)
- Device change requires Manager/HR approval with audit trail
- Owner override available for edge cases, fully audit-logged

### 7.3 — "Time Manipulation" Prevention

- Server time is authoritative (not client time)
- `clientTimestamp` is metadata only
- `serverReceivedAt` uses Firestore server timestamp
- Clock skew > 5 minutes between client and server generates a warning log (but does not reject — clock skew is common)

---

## 8 — Rate Limit Monitoring

### 8.1 — Metrics to Track

| Metric | Alert Threshold | Dashboard |
|---|---|---|---|
| Rate limit hits per hour | > 20 | Admin dashboard |
| Locked accounts (current) | > 5 | Admin dashboard |
| Locked employees (current) | > 3 | Admin dashboard |
| GPS spoof detections per day | > 1 | Owner dashboard |
| Mock location detections per day | > 1 | Owner dashboard |

### 8.2 — Audit Entries for Rate Limiting

Every rate limit event generates an audit entry:

```json
{
  "actionType": "RATE_LIMIT_TRIGGERED",
  "actorUid": "<uid>",
  "actorRole": "Employee",
  "targetType": "rate_limit",
  "targetId": "att_submit:emp_001",
  "reason": "10 attendance submissions in 1 minute",
  "before": { "count": 9 },
  "after": { "count": 10, "blocked": true, "blockDurationMs": 300000 },
  "serverTimestamp": "<serverTimestamp>",
  "sourcePlatform": "mobile"
}
```
