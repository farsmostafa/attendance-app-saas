# Attendance Adjustment Request Workshop (MVP Gate)

- Date: 2026-05-06
- Status: Design spec — not implemented
- Purpose: lock the exact request payload and lifecycle for attendance-adjustment requests without inventing HR behavior

## 1) Why This File Exists

- Device-change requests and attendance-adjustment requests are two distinct workflows that must be clearly separated in the contract layer.
- Attendance-adjustment requests touch payroll-facing truth, so a vague payload would create hidden product decisions.
- This workshop narrows the MVP to the smallest safe shape that still solves real correction needs.

## 2) Already Approved Context

- Attendance session truth remains server-owned.
- Original events/sessions must not be deleted.
- Adjustment must preserve audit traceability.
- Approved attendance records can become `Adjusted` only through approved request flow.
- Manager and HR approve normal adjustments.
- Owner can override blocked cases with mandatory audit reason.

## 3) Conservative MVP Recommendation

### Submission Scope

- MVP recommendation:
  - self-submit only for the authenticated employee
- Reason:
  - keeps responsibility and audit clean in phase-1
  - avoids inventing "submit on behalf" edge cases too early

### Required Fields

- `tenantId`
- `employeeId`
- `targetSessionId`
- `reason`

### Optional Fields

- `attachments`

### Requested Correction Payload

- `requestedAdjustment.requestedCheckInAt` nullable
- `requestedAdjustment.requestedCheckOutAt` nullable

### Validation Rules

- At least one of:
  - `requestedCheckInAt`
  - `requestedCheckOutAt`
    must be provided
- The request must not be empty
- The request must target an existing session in the same tenant for the same employee
- Final adjusted session must be recomputed by server rules only

## 4) Explicitly Excluded From MVP Payload

- direct override of `workedMinutes`
- direct override of `overtimeMinutes`
- direct override of `lateMinutes`
- direct override of `earlyLeaveMinutes`
- shift reassignment
- branch reassignment
- deletion of original events
- raw freeform JSON patching

## 5) Server Effect Recommendation

- Approval should:
  - keep the original session record traceable
  - create an adjusted authoritative session snapshot
  - set `finalizationState = Adjusted`
  - link back using `adjustedFromSessionId`
  - create a `MANUAL_ADJUSTMENT_APPLIED` event for traceability
- Recalculated fields:
  - `workedMinutes`
  - `lateMinutes`
  - `earlyLeaveMinutes`
  - `overtimeMinutes`
- Rule:
  - no approver manually types final numeric totals in MVP

## 6) Why This Recommendation Is Safe

- It solves the common case:
  - wrong or missing check-in time
  - wrong or missing check-out time
- It avoids dangerous flexibility:
  - no manual payroll-number overrides
  - no direct event deletion
  - no hidden admin superpowers

## 7) Approval Gate

- If approved, implementation can safely proceed with:
  - request contracts
  - approve/reject flow
  - adjusted-session projection
  - adjustment timeline + audit
- If not approved, this file must be updated before any adjustment code lands.
