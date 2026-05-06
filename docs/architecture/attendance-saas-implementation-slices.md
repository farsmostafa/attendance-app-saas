# Attendance SaaS Implementation Slices (Baseline v1.0)

- Date: 2026-05-06
- Status: All slices at Not Started — zero-code phase
- Goal: break implementation into small vertical slices with clear done criteria

## 1) Why This File Exists
- It prevents trying to build the whole system in one pass.
- It lets us ship safe internal progress with less chaos.
- It gives the agent clear bounded tasks without inventing missing pieces.

## 2) Slice Strategy
- Each slice should include:
  - minimal docs update if behavior changes
  - minimal code path
  - validation path
  - explicit done definition
- Build shared contracts early, but delay large UI breadth until core flows are stable.

## 3) Recommended Slice Order

### Slice 1: Workspace And Tooling Foundation
- Includes:
  - repo scaffold
  - TypeScript strict config
  - workspace scripts
  - CI skeleton
  - env schema loader
- Done when:
  - install succeeds
  - typecheck succeeds
  - env validation runs
- Current status:
  - Not Started

### Slice 2: Shared Contracts And Enums
- Includes:
  - contract schemas
  - shared enums
  - reason codes
  - state types
- Done when:
  - contracts compile
  - runtime validation tests exist
- Current status:
  - Not Started

### Slice 3: Auth And Tenant Context
- Includes:
  - Firebase Auth bootstrap
  - member lookup
  - tenant context resolution
  - role guard foundation
- Done when:
  - authenticated user can resolve tenant/member role safely
- Current status:
  - Not Started

### Slice 4: Branches, Employees, And Shifts Admin Core
- Includes:
  - branch CRUD
  - wifi node management
  - employee records
  - shift assignment creation
- Done when:
  - owner/hr/admin screens can manage these records safely
- Current status:
  - Not Started

### Slice 5: Attendance Event Submission Pipeline
- Includes:
  - client capture
  - offline queue shell
  - submit attendance function
  - event persistence
  - duplicate and sequence validation
- Done when:
  - event goes from client to raw stored event with verified outcome
- Current status:
  - Not Started

### Slice 6: Attendance Session Projection
- Includes:
  - session upsert logic
  - worked minutes
  - late and overtime calculation
  - rejection handling
- Done when:
  - one shift can produce one authoritative session summary
- Current status:
  - Not Started

### Slice 7: Requests And Approvals
- Includes:
  - device-change requests
  - attendance-adjustment requests
  - manager/hr approvals
  - owner override
  - audit hooks
- Done when:
  - complete request lifecycle works end-to-end
- Current status:
  - Not Started

### Slice 8: Auto Check-Out And Schedulers
- Includes:
  - stale active session scan
  - auto checkout generation
  - audit recording
- Done when:
  - active sessions close safely according to policy
- Current status:
  - Not Started

### Slice 9: Reports And Admin Operations
- Includes:
  - session list
  - filters
  - exports
  - holiday management
  - policy management
- Done when:
  - admin can operate the system without raw database access
- Current status:
  - Not Started

### Slice 10: Hardening
- Includes:
  - edge-case fixes
  - monitoring
  - load review
  - CI tightening
  - security review
- Done when:
  - pilot-ready baseline is stable
- Current status:
  - Not Started

## 4) Slice Guardrails
- Never start a later slice by bypassing missing foundations from earlier slices.
- UI breadth should not outrun backend truth model.
- Schema contracts should land before large feature screens.
- Audit coverage should be added with each sensitive slice, not postponed to the end.

## 5) Best Current Next Slice
- Begin with `Slice 1`: Workspace And Tooling Foundation.
- Reason:
  - No code has been written yet. This project is at the zero-code documentation phase.
  - All slices must be implemented from scratch after documentation is finalized.
  - Repo scaffold, shared contracts, and tooling foundations must exist before any feature work.
- Cost-gate overlay:
  - continue UI and local foundations
  - do not deploy Firebase Functions or enable paid-risk App Check enforcement without explicit approval
  - before pilot readiness, create a clear Spark/free demo path or approve the production trusted backend path
