# Attendance SaaS Contracts Blueprint (Baseline v1.0)

- Date: 2026-05-06
- Status: Design spec — not implemented
- Goal: define the typed contracts and enums that must exist before implementation

## 1) Why This File Exists

- Firestore examples show data shape conceptually.
- This file defines what must become shared TypeScript and runtime-validated contracts.
- It prevents random field names, mismatched enums, and silent schema drift between client and server.

## 2) Contract Layers

### Domain Enums

- Purpose:
  - centralize statuses, reason codes, and event types
- First enums to create:
  - `Role`
  - `MemberStatus`
  - `EmployeeStatus`
  - `AttendanceEventType`
  - `VerificationState`
  - `AttendanceSessionStatus`
  - `RequestType`
  - `RequestStatus`
  - `AuditActionType`
  - `RejectionReasonCode`

### Document Contracts

- Purpose:
  - type the Firestore document shapes used by client and backend
- First document contracts:
  - `TenantDoc`
  - `MemberDoc`
  - `BranchDoc`
  - `WifiNodeDoc`
  - `EmployeeDoc`
  - `AssignedShiftDoc`
  - `AttendanceEventDoc`
  - `AttendanceSessionDoc`
  - `RequestDoc`
  - `RequestTimelineEntryDoc`
  - `AttendancePolicyDoc`
  - `HolidayDoc`
  - `AuditEntryDoc`

### Payload Contracts

- Purpose:
  - validate external input at API boundaries
- First payload contracts:
  - `SubmitAttendanceEventInput`
  - `SubmitAttendanceEventResult`
  - `QueuedAttendanceEventLocal`
  - `SubmitRequestInput`
  - `ApproveRequestInput`
  - `RejectRequestInput`
  - `OwnerOverrideInput`
  - `UpdatePolicyInput`
  - `BindDeviceInput`

### Environment Contracts

- Purpose:
  - validate runtime configuration
- First env contracts:
  - `ClientEnv`
  - `FunctionsEnv`

### Identity And Session Contracts

- Purpose:
  - keep auth, tenant membership, and current-session shape consistent across client and server
- First identity/session contracts:
  - `AuthUserProfile`
  - `PlatformUserDoc`
  - `TenantSummary`
  - `TenantSessionMember`
  - `TenantSessionContext`
  - `ResolveTenantContextInput`
  - `ResolveTenantContextResult`

## 3) Naming Rules

- Contract names should end with `Doc` for stored documents.
- Input payloads should end with `Input`.
- Output payloads should end with `Result` if needed later.
- Enum names should be singular and PascalCase.
- Firestore field names should stay stable once published.

## 4) First Enums Baseline

### Role

- `Owner`
- `Manager`
- `HR`
- `Employee`
- `SuperAdmin`

### AttendanceEventType

- `CHECK_IN`
- `CHECK_OUT`
- `AUTO_CHECK_OUT`
- `MANUAL_ADJUSTMENT_APPLIED`

### VerificationState

- `CapturedLocal`
- `PendingVerification`
- `Final`
- `Rejected`
- `Adjusted`

### RejectionReasonCode

- `DEVICE_MISMATCH`
- `OUTSIDE_GEOFENCE`
- `BSSID_NOT_ALLOWED`
- `SHIFT_NOT_ASSIGNED`
- `DUPLICATE_EVENT`
- `OFFLINE_TOO_OLD`
- `INVALID_SEQUENCE`
- `POLICY_VIOLATION_OTHER`

### RequestType

- `DEVICE_CHANGE`
- `ATTENDANCE_ADJUSTMENT`

## 5) Contract Priorities

### Priority 1

- attendance event input
- attendance event doc
- attendance session doc
- request doc
- attendance policy doc
- env contracts

### Priority 2

- branch doc
- wifi node doc
- employee doc
- member doc
- audit entry doc

### Priority 3

- reporting query contracts
- export payloads
- admin dashboard aggregates

## 6) Validation Strategy

- Use `zod` as runtime validator for payload and env contracts.
- Use TypeScript inferred types from `zod` where possible.
- Do not keep separate handwritten type and schema unless needed.
- Parse external input at function boundary before business logic.

## 7) Guardrails

- No contract should use `any`.
- No contract field should appear in code before being named here or in a directly linked schema doc.
- No client-only contract should define authoritative attendance result fields as writable input.

## 8) Output Of This Phase

- `packages/contracts` should eventually contain these contracts.
- `packages/domain` should consume enums and pure value objects only.
- Current status:
  - Not Started — no code has been written yet.
  - All contracts listed above must be implemented from scratch.
  - Test execution will use `node --experimental-strip-types` as a temporary local-safe runner.
