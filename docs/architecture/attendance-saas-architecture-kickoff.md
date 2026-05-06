# Attendance SaaS Architecture Kickoff (Phase 2 Start)

- Date: 2026-05-06
- Status: Approved design spec — not implemented
- Source PRD: `docs/prd/attendance-saas-prd-draft.md`

## 1) Goal

- Translate the approved PRD into technical architecture, schema, module boundaries, and implementation sequence.

## 2) Mandatory Reference Docs

- `docs/prd/attendance-saas-prd-draft.md`
- `docs/prd/rules-state-workshop.md`
- `docs/prd/roles-security-audit-proposals.md`
- `docs/prd/agent-execution-constraints.md`
- `docs/prd/integration-playbook.md`

## 3) Confirmed Product Constraints

- Multi-tenant SaaS with strict tenant isolation.
- Expo + React Native Web frontend.
- Firebase backend and Vercel web hosting.
- Mobile verification = Device + BSSID + Location.
- Web verification = Device + Location + App Check.
- Offline support exists, but events remain `PendingVerification` until validated.
- Approved rule locks must be preserved exactly as documented in PRD.

## 4) Architecture Deliverables For This Phase

- System context and component diagram
- Firestore entity and collection design
- Authorization and tenant isolation design
- Attendance verification pipeline design
- Offline sync and conflict-handling design
- Shared contracts and validation blueprint
- App structure and shared module boundaries
- Environment config contract for `dev`, `staging`, `prod`
- Output docs:
  - `attendance-saas-firestore-data-model.md`
  - `attendance-saas-firestore-document-examples.md`
  - `attendance-saas-app-structure.md`
  - `attendance-saas-repo-scaffold-plan.md`
  - `attendance-saas-environment-config-contract.md`
  - `attendance-saas-verification-pipeline.md`
  - `attendance-saas-github-workflow.md`
  - `attendance-saas-contracts-blueprint.md`
  - `attendance-saas-implementation-slices.md`

## 5) Immediate Workstreams

### Workstream A: System Structure

- Decide repo/app structure for Expo + web + shared logic.
- Define where domain logic lives vs UI vs infra integrations.

### Workstream B: Data Model

- Define tenant, branch, employee, shift, attendance event, request, approval, and audit entities.
- Mark immutable fields, derived fields, and indexed fields.

### Workstream C: Verification Pipeline

- Define event ingestion flow from client capture to final validation.
- Define duplicate protection, idempotency, and rule evaluation order.

### Workstream D: Security And Config

- Define environment variables and secret boundaries.
- Define server-side tenant verification path.
- Define App Check enforcement points.

### Workstream E: Design System Handoff

- Define how internal design decisions become tokens/components, not runtime dependencies.
- Define light/dark mode strategy and RTL baseline.

## 6) Technical Decisions To Close In This Phase

- Repo structure and package boundaries
- Firestore tenancy model and collection layout
- Device-binding storage and reset workflow representation
- Request/approval model representation
- Offline queue and retry strategy
- Shared config schema for policies and environment values

## 7) Non-Negotiable Constraints

- No hardcoded keys, IDs, or secrets
- No `any` in app code
- No business-rule invention outside approved docs
- Server time is authoritative for attendance decisions
- Audit entries are append-only

## 8) Exit Criteria

- Architecture review completed
- Core entity model approved
- Technical open decisions reduced to implementation-safe level
- First implementation milestone can start without business ambiguity
- All architecture documents are documentation-only; no code has been written yet.
