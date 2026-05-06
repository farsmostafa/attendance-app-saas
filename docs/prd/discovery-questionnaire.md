# PRD Discovery Questionnaire (v0.5)

- Date: 2026-05-06
- Status: Reference document — not implemented

## A) Roles & Permissions

1. Who can create/update/delete branches?
   - Confirmed baseline:
     - Owner: create/update/view
     - Manager: update/view for scoped branches only
     - HR: view only
   - Delete behavior remains intentionally deferred from current implementation.
     1.1 Who can manage Wi-Fi nodes?
   - Confirmed baseline:
     - Owner: create/update/disable/view across all company branches
     - Manager: create/update/disable/view for scoped branches only
     - HR: view only
   - Hard delete is out of MVP; status-based disable only.
2. Who can assign employee shifts?
3. Who can approve device change requests?
   - Confirmed: Manager or HR.
4. Who can submit manual attendance adjustment?
   - Design decision:
     - device-change requests should be self-submit only for the authenticated employee
     - manual attendance-adjustment should be self-submit only in MVP
     - approved payload shape:
       - `targetSessionId`
       - `reason`
       - optional `attachments`
       - `requestedAdjustment.requestedCheckInAt`
       - `requestedAdjustment.requestedCheckOutAt`
5. Who can approve manual attendance adjustment?
   - Baseline role approval remains approved in policy docs.
   - Design rule:
     - approval must recompute the authoritative session on the server
     - approvers must not type final derived totals manually in MVP
6. Who can declare company holiday?
7. Who can export reports?
8. Who can override or unlock a blocked attendance case?
   - Confirmed: Company Owner can override exceptional cases (must be audit-logged).
9. Who can create/update/deactivate employee records?
   - Confirmed:
     - Owner + HR: create/update/deactivate full record
     - Manager: update operational fields only within scope
     - Employee: no employee-record management permissions
   - Approved manager-operational subset:
     - `primaryBranchId`
     - `member.scope.branchIds`
     - `member.scope.departmentIds`
     - `operationalNotes`
10. Employee account creation path

- Confirmed:
  - Owner or HR creates the employee record and Auth user up front
  - system sends first-password setup email automatically
  - login remains `email + password`
- Technical constraint:
  - employee creation must reject `authEmail` if it already exists in the current Firebase Auth project
  - shared cross-tenant auth-user reuse is not allowed in MVP

11. Role account creation path

- Confirmed:
  - Super Admin creates the initial tenant `Owner`
  - `Owner` creates `HR`, `Manager`, and `Employee`
  - `HR` creates `Employee` only
  - `Manager` does not create role accounts in MVP

12. Employee creation minimum fields

- Confirmed required:
  - `employeeCode`
  - `fullName`
  - `authEmail`
  - `primaryBranchId`
  - `status`
  - `weeklyOffConfig.days`
- Confirmed optional:
  - `profilePhotoUrl`
- Deferred for later workshop:
  - `phoneNumber`
  - `jobTitle`
  - `department`
  - `hireDate`
  - `gender`
  - `birthDate` / age data
  - HR-sensitive identity fields

## B) Attendance Rules

1. Check-in/check-out model:
   - one attendance pair per shift (confirmed)
   - MVP scope: self-capture only for the authenticated member's linked employee record
2. Grace period: 15 minutes default (confirmed as default)
3. Early-out threshold (minutes)
4. Auto check-out timeout: 60 minutes outside verification conditions (confirmed target)
5. Auto check-out timestamp rule:
   - Confirmed: last verified presence time
6. Overtime rule and rounding method
   - Confirmed: exact minutes
7. Overtime approval needed or fully automatic payroll-ready value?
   - Confirmed: fully automatic

## C) Verification Signals

1. Required signals policy (device / BSSID / geofence)
2. Per-branch geofence radius defaults
3. Multi-branch employee support
4. Handling temporary signal loss (wifi/location) during shift
5. Web-client policy when BSSID is unavailable (confirmed): Device + Location + Firebase App Check

## D) Offline & Sync

1. What can be recorded offline?
2. Conflict resolution after reconnect
3. Max offline age accepted for sync
   - Confirmed: 24 hours
4. Rejection reasons shown to employee
5. Should offline events remain pending until server-side verification?
   - Confirmed: Yes (Pending Verification model)

## G) Integrity Guards

1. Duplicate window for same event type
   - Confirmed: <= 2 minutes is rejected
2. Invalid event sequence (e.g., check-out before check-in)
   - Confirmed: reject immediately
3. Temporary signal loss during active shift
   - Confirmed: 60-minute timer then auto check-out at last verified presence
4. Device binding uniqueness
   - Confirmed:
     - within one tenant, one `deviceId` cannot be bound to more than one active employee
     - re-use requires unbind or approved device-change workflow first

## E) Reporting

1. Must-have reports for phase-1
2. Export formats (CSV/XLSX/PDF)
3. Required filters (date range, branch, department, employee)

## F) Compliance & Audit

1. Audit log events list
2. Data retention period
3. Soft delete vs hard delete rules
4. PII protection requirements

## References

- `rules-state-workshop.md`
- `roles-security-audit-proposals.md`
- `project-roadmap.md`
- `prompt-packs.md`
- `agent-execution-constraints.md`
- `integration-playbook.md`
- `agent-supervisor-workflow.md`
- `external-connection-verification-gate.md`
- `docs/architecture/attendance-saas-architecture-kickoff.md`
- `docs/templates/universal-project-template.md`
- `docs/architecture/attendance-saas-github-workflow.md`
