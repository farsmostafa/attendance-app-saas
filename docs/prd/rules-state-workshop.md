# Rules & State Diagram Workshop (Signed Decisions Applied)

- Date: 2026-05-06
- Purpose: discuss and sign off attendance event rules before implementation
- Status: Approved design spec — not implemented

## 1) Event State Model (Proposed)

### States
- `CapturedLocal`: event captured on device/client (online or offline).
- `PendingVerification`: sent/queued, waiting server validation.
- `Final`: accepted and counted in official attendance calculations.
- `Rejected`: rejected with machine-readable reason code and user-visible message.
- `Adjusted`: original record kept, but corrected through approved request flow.

### Why this model
- Prevents losing events when offline.
- Prevents counting untrusted data directly.
- Preserves auditability for legal/HR review.

## 2) Proposed State Diagram (Text)

```text
CapturedLocal
   -> PendingVerification
      -> Final
      -> Rejected
Final
   -> Adjusted (only via approved manual-adjustment or owner-override flow)
Rejected
   -> Adjusted (only via approved exceptional workflow)
```

## 3) Proposed Transition Rules (For Discussion)

1. `CapturedLocal -> PendingVerification`
- Trigger: event saved locally or received by API.
- Required fields: tenantId, employeeId, shiftId, eventType, clientTimestamp, deviceId.

2. `PendingVerification -> Final`
- Conditions:
  - authenticated user/session valid
  - policy checks pass for platform
  - no conflict/duplicate violation
  - event inside valid time envelope for assigned shift

3. `PendingVerification -> Rejected`
- Any hard policy violation or stale offline sync beyond allowed max age.

4. `Final -> Adjusted`
- Only through approved request.
- Must keep immutable link to original record.

## 4) Rejection Reason Codes (Proposed)
- `DEVICE_MISMATCH`
- `OUTSIDE_GEOFENCE`
- `BSSID_NOT_ALLOWED`
- `SHIFT_NOT_ASSIGNED`
- `DUPLICATE_EVENT`
- `OFFLINE_TOO_OLD`
- `INVALID_SEQUENCE`
- `POLICY_VIOLATION_OTHER`

## 5) Decisions Confirmed

1. Offline max age for accepting delayed sync:
- Confirmed: 24 hours.

2. Duplicate window:
- Confirmed: reject same event type in <= 2 minutes.

3. Invalid sequence handling:
- Example: check-out before check-in in same shift.
- Confirmed: reject immediately.

4. Overtime rounding:
- Confirmed: exact minutes.

5. Temporary signal loss during active shift:
- Confirmed: keep shift open; start timer; auto check-out at 60 minutes.
- Confirmed checkout timestamp rule: last verified presence timestamp.

## 6) Security Rule Pack (Proposed, Non-Final)
- Phase-1 enforcement:
  - block on hard failures (device mismatch, out-of-policy location/BSSID)
  - warn + audit on suspicious patterns (rapid GPS jumps, repeated near-boundary attempts)
- Keep escalation levels:
  - `Warn` -> `Block` -> `Manual Review`

## 7) Sign-Off Checklist
- [ ] state names approved
- [ ] transition rules approved
- [ ] rejection codes approved
- [x] offline max age selected
- [x] duplicate window selected
- [x] overtime rounding selected
- [x] temporary signal loss behavior selected
