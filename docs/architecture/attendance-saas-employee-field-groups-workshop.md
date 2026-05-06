# Attendance SaaS Employee Field Groups Workshop

- Date: 2026-05-06
- Status: Approved design spec — not implemented
- Goal: close employee profile field boundaries before implementing create/update/deactivate operations

## 1) Why This File Exists

- It prevents us from turning vague HR ideas into source-of-truth schema too early.
- It separates approved attendance-critical fields from still-open HR/profile fields.
- It keeps manager permissions narrow until the exact operational field set is approved.

## 2) Locked Decisions Already Approved

- `Owner + HR` own the full employee master record.
- `Manager` can update operational employee fields only within scope.
- `Employee` can view the self profile only.
- Employee records may exist before first device binding.
- `currentDevice` is therefore allowed to be `null` before the first approved device bind.
- Inside one tenant, one `deviceId` cannot be bound to more than one active employee.
- Owner or HR creates the employee record and Auth user up front.
- `memberUid` should stay required in MVP because account creation is part of employee creation, not a later linking flow.

## 3) Approved MVP Field Baseline

- These fields are the approved minimum baseline for the employee document shape:

### Identity And Assignment

- `employeeCode`
- `fullName`
- `status`
- `memberUid`
- `primaryBranchId`

### Attendance Policy Linkage

- `weeklyOffConfig.days`

### Device Binding Snapshot

- `currentDevice` nullable
- `currentDevice.deviceId` when bound
- `currentDevice.boundAt` when bound
- `currentDevice.boundBy` when bound
- `currentDevice.status` when bound

### System Fields

- `createdAt`
- `updatedAt`

## 4) Creation-Time Field Baseline Approved

- These are the minimum fields approved for the employee creation flow:

### Required At Employee Creation

- `employeeCode`
- `fullName`
- `authEmail`
- `primaryBranchId`
- `status`
- `weeklyOffConfig.days`

### Optional At Employee Creation

- `profilePhotoUrl`

### Important Notes

- `authEmail` is the single login email for MVP.
- The same `authEmail` is used for:
  - Firebase Auth identity
  - first-password setup email
  - normal login afterward
- `authEmail` does not have to be a company-domain email.
- It may be a personal email if that is what the company uses operationally.
- The identity source of truth may live in the Auth/member layer without blindly duplicating email into every employee document.
- MVP delivery path for the first-password setup email:
  - after successful employee creation, the admin client automatically triggers Firebase password-reset delivery for the approved `authEmail`
  - this preserves the product requirement that the system sends the email automatically without forcing manual HR steps
- Current conservative implementation baseline:
  - employee creation rejects `authEmail` values that already exist in the current Firebase Auth project
  - shared cross-tenant auth-user reuse is not allowed in MVP

### Deferred Until Later Discussion

- `phoneNumber`
- `jobTitle`
- `department`
- `hireDate`
- `gender`
- `birthDate` or age-related data
- legal or national identifiers
- any additional HR-sensitive fields

## 5) What Is Still Intentionally Open

- We have not yet approved the richer employee profile shape.
- We have not yet approved which exact operational fields a manager can update.
- We have not yet approved sensitive HR fields such as legal IDs or personal contact fields.

## 6) Candidate Field Groups For Discussion

- Everything in this section is discussion-only and is not approved just because it appears here.

### Candidate Master HR Fields

- phone number
- national or legal ID
- job title
- department or team reference
- hire date
- emergency contact

### Candidate Operational Fields

- branch assignment refinements
- team or scope mapping
- operational notes
- schedule-related flags if they belong on the employee and not on shifts

## 6.1) Approved Manager-Editable Operational Fields For MVP

- `primaryBranchId`
- `member.scope.branchIds`
- `member.scope.departmentIds`
- `operationalNotes`

### Mapping Note

- `team/scope assignment` is mapped in MVP to the existing member-scope structure instead of introducing a new team entity too early.

### Candidate Sensitive Fields

- legal identifiers
- personal contact details
- private HR notes
- attachments or employee documents

## 7) Guardrails Before Employee Write Flows

- No new employee field may be added to code unless it is approved here or in the PRD source-of-truth docs.
- No manager-editable field list may be implemented until the operational subset is approved.
- No sensitive field may be exposed to manager scope unless explicitly approved.
- No onboarding/linking assumption may be encoded into create flows until the account-linking path is closed.
- Any future bind flow must reject duplicate active `deviceId` ownership inside the same tenant and require unbind or approved device-change flow first.

## 8) Next Decisions To Close

- Decide which employee fields are required on day one vs optional.
- Decide which fields are manager-editable operational fields.
- Decide which fields are HR/Owner only.
- Decide whether any sensitive fields are in-scope for MVP or deferred.

## 9) Exit Criteria

- Employee field groups approved.
- Manager operational field subset approved.
- Sensitive-field boundary approved.
- Employee write flows unblocked for the next `Slice 4` step.
