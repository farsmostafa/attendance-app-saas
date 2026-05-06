# Attendance SaaS Verification Pipeline (Baseline v1.1)

- Date: 2026-05-06
- Status: Architecture baseline — not implemented

## 1) Goal

- Accept attendance intent from client safely.
- Preserve offline usability.
- Keep final attendance decisions on trusted backend only.
- Cost-gate caveat:
  - the trusted backend must be deployed via Cloud Functions before production attendance finalization
  - the live Spark-first site must not be described as production-secure for attendance finalization until functions are deployed or an explicitly reviewed alternative is approved

## 2) High-Level Flow

```text
Client capture
  -> local queue (`CapturedLocal`)
  -> submit to backend entrypoint
  -> backend writes raw `attendanceEvent` (`PendingVerification`)
  -> backend validates rules in order
  -> backend upserts `attendanceSession`
  -> backend marks event `Final` or `Rejected`
  -> backend appends audit entries when required
```

## 3) Client Capture Stage

- Precondition:
  - first successful login must complete device binding before attendance capture is expected to finalize successfully
  - a dedicated `bindCurrentDevice` callable must be implemented for:
    - first-device binding when `currentDevice` is `null`
    - no-op revalidation when the same bound device logs in again
    - completing a reserved `pending_reset` device after approved change workflow
- Client collects:
  - authenticated member context
  - employee context
  - device identifier
  - branch candidate
  - shift candidate
  - platform-specific verification evidence
  - client timestamp
- If network is unavailable:
  - store event locally in SQLite queue (native) or fallback storage (web)
  - mark local state as `CapturedLocal`
- Client must not assume success before backend response.

## 4) Backend Entry Point

- Recommended interface:
  - callable or HTTPS Cloud Function such as `submitAttendanceEvent`
- Required payload validation:
  - tenant membership
  - role eligibility
  - event type
  - idempotency key
  - payload schema
- Capture should be self-only for the authenticated member's linked employee record in MVP.
- Raw event ids should be deterministic from tenant + employee + shift + idempotency key.
- Deployment note:
  - Cloud Function deployment is blocked by the approved Spark-first cost gate
  - local/emulator development may continue
  - any temporary direct-client Firestore path must be treated as demo-only unless separately reviewed for security

## 5) Validation Order

- Step 1:
  - authenticate caller and derive tenant from trusted membership lookup
- Step 2:
  - resolve employee and assigned shift
- Step 3:
  - reject duplicates using `idempotencyKey` and duplicate window rule
- Step 4:
  - validate event sequence against existing session state
- Step 5:
  - evaluate platform policy:
    - mobile = device + BSSID + location
    - web = device + location + App Check
- Step 6:
  - evaluate holiday and shift time envelope
- Step 7:
  - write final decision and update session summary
- Implementation note:
  - branch policy resolution must be implemented
  - mobile should enforce configured active Wi-Fi presence plus boolean verification snapshot fields
  - client collectors should derive location and Wi-Fi match booleans from runtime signals
  - active company holidays should cause server-side attendance rejection on matching branch-local dates
  - exact raw BSSID and raw geo-evidence persistence is deferred to later hardening/platform integration

## 6) Persistence Rules

### Raw Event

- Always persist the raw event attempt once backend accepts the payload shape.
- Set `verificationState` to:
  - `PendingVerification`
  - then `Final` or `Rejected`

### Session Summary

- Upsert one authoritative session per employee-shift occurrence.
- Session fields must be recalculated from approved events only.
- `workedMinutes` and `overtimeMinutes` use exact-minute precision.
- Implementation plan:
  - accepted `CHECK_IN` opens a session
  - accepted `CHECK_OUT` closes the session and calculates late/early/worked/overtime minutes
  - rejected events must not overwrite an already-approved open/closed session summary

## 7) Auto Check-Out Pipeline

- Background scheduler scans active sessions.
- If last verified presence is older than configured threshold:
  - generate `AUTO_CHECK_OUT` event
  - use last verified presence timestamp as official checkout time
  - update session summary
- Deployment note:
  - scheduled production jobs require billing-sensitive infrastructure
  - deployment is intentionally deferred behind the cost gate

## 8) Offline Retry Strategy

- Client retries queued events when connectivity returns.
- Reject if server sees event age > 24 hours.
- Use deterministic `idempotencyKey` per captured event.
- If retry arrives after session already finalized incompatibly:
  - reject with explicit reason code.
- Implementation plan:
  - queue shell and retry orchestration must be implemented on the client
  - queued entries transition locally between `CapturedLocal` and `PendingVerification`
  - non-retryable purge strategy is intentionally conservative and deferred
  - automatic flush triggers from app lifecycle/connectivity must be wired

## 9) Rejection Reason Baseline

- `DEVICE_MISMATCH`
- `OUTSIDE_GEOFENCE`
- `BSSID_NOT_ALLOWED`
- `SHIFT_NOT_ASSIGNED`
- `DUPLICATE_EVENT`
- `OFFLINE_TOO_OLD`
- `INVALID_SEQUENCE`
- `POLICY_VIOLATION_OTHER`

## 10) Audit Hooks

- Device change approval
- Manual attendance adjustment approval/rejection
- Owner override
- Policy changes affecting validation
- Auto-checkout generated by scheduler
- Implementation plan:
  - approved manual adjustments must recompute the target attendance session on the server
  - a `MANUAL_ADJUSTMENT_APPLIED` event must be appended for traceability
  - MVP shape is conservative:
    - only requested check-in/check-out timestamps are editable by request
    - derived minute totals remain server-recomputed only

## 11) Non-Negotiable Rules

- Server time is authoritative.
- Client time is metadata only.
- Final decisions never happen only on the client.
- Rejected events remain stored for traceability.
