# Roles, Security, and Audit Baseline (MVP Approved)

- Date: 2026-05-06
- Status: Approved design spec — not implemented

## 1) Roles Matrix (Approved)

### Owner

- Can create role accounts:
  - `HR`: yes
  - `Manager`: yes
  - `Employee`: yes
- Wi-Fi nodes:
  - create/update/disable/view: yes across all company branches
- Manage branches:
  - create: yes
  - update: yes
  - view: yes
- Manage employee records:
  - create/update/deactivate full record: yes
  - operational updates: yes
  - view: yes
- Manage company policies: yes
- Assign shifts: yes
- Approve manual adjustments: yes
- Approve device changes: yes
- Declare holidays: yes
- Export all reports: yes
- Override blocked cases: yes (mandatory reason + audit)

### Manager

- Can create role accounts: no
- Wi-Fi nodes:
  - create/update/disable/view: yes for scoped branches only
- Manage branches:
  - create: no
  - update: yes (scoped branches only)
  - view: yes (scoped branches only)
- Manage employee records:
  - create/update/deactivate full record: no
  - operational updates: yes (scoped employees only)
  - view: yes (scoped employees only)
  - approved operational field subset:
    - `primaryBranchId`
    - employee scope assignment via `member.scope.branchIds`
    - employee scope assignment via `member.scope.departmentIds`
    - `operationalNotes`
- Manage company policies: view only
- Assign shifts: yes (for team scope)
- Approve manual adjustments: yes
- Approve device changes: yes
- Declare holidays: no
- Export reports: scoped (team/branch)
- Override blocked cases: no

### HR

- Can create role accounts:
  - `Employee`: yes
  - `HR`, `Manager`, `Owner`: no
- Wi-Fi nodes:
  - view: yes
  - create/update/disable: no
- Manage branches:
  - create: no
  - update: no
  - view: yes
- Manage employee records:
  - create/update/deactivate full record: yes
  - operational updates: yes
  - view: yes
- Manage company policies: view only
- Assign shifts: yes (full employee scope)
- Approve manual adjustments: yes
- Approve device changes: yes
- Declare holidays: yes (with owner visibility)
- Export reports: full company HR scope
- Override blocked cases: no

### Employee

- Check-in/check-out: yes (assigned shifts only)
- Capture scope:
  - self only in the current attendance-submission foundation
- Submit requests: yes
- View own records: yes
- Manage employee records:
  - full record: no
  - operational updates: no
- Policy management: no
- Approvals: no

## 2) Security Baseline (Approved)

1. Authentication

- Email/password with secure password policy.
- Session invalidation on password reset and suspicious activity.
- MVP first-password setup delivery:
  - system behavior: automatic
  - baseline implementation path: after successful employee creation, the admin client triggers Firebase password-reset delivery for the approved `authEmail`

2. Authorization

- Role-based access with tenant scoping at API and data layers.
- Every write operation validates tenantId ownership server-side.
- Scoped branch actions must enforce both role permission and branch membership when the actor is not globally scoped.
- MVP identity rule:
  - the same `authEmail` must not be reused across multiple tenants inside the current Firebase Auth project
  - cross-tenant shared-auth identity is intentionally out of scope for MVP

3. Platform checks

- Mobile: device binding + BSSID + geofence.
- Web: device binding + geofence + App Check.
- MVP scope rules:
  - attendance submission must accept only self-capture for the authenticated member's linked employee record
  - on-behalf capture remains out of MVP attendance submission and belongs to request/adjustment workflows instead
  - request workflow constraints:
    - device-change requests should be self-submit only for the authenticated employee
    - approved device-change requests must move the employee binding into a reserved `pending_reset` state until the new device completes first-login binding
    - attendance-adjustment requests should be self-submit only in MVP
    - attendance-adjustment payload must be limited to requested check-in/check-out timestamps only
    - final worked/late/early/overtime values must remain server-recomputed only

4. Abuse controls

- Rate limiting for attendance endpoints.
- Replay protection using nonce/event idempotency keys.
- Repeated failure lock policy (temporary block + manager notification).
- Device binding must be enforced server-side as tenant-scoped unique ownership for active employees.
- If a bind request targets a device already bound to another active employee in the same tenant, the bind must be rejected until unbind or approved device-change flow completes.

5. Data integrity

- Server time anchoring for final decision timestamps.
- Client timestamp kept as metadata only.

## 3) Audit Baseline (Approved)

1. Must-log events

- login success/failure
- check-in/check-out create/finalize/reject
- policy changes
- role changes
- branch/geofence changes
- BSSID allowlist changes
- device bind/unbind attempts and rejections
- request approvals/rejections
- owner overrides

2. Audit fields

- actorId, actorRole, tenantId, targetEntityId, actionType
- oldValue, newValue
- reason (mandatory on override/rejection)
- serverTimestamp, clientTimestamp, sourcePlatform, ip metadata

3. Retention proposal

- Hot query store: 12 months
- Archive store: additional 24 months
- Total: 36 months (adjustable by legal/business needs)

4. Immutability

- Audit entries append-only.
- No update/delete from product UI.
- Correction is done by new compensating event only.
