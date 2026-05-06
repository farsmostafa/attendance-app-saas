# Attendance SaaS Prompt Packs (For Agent Collaboration)

- Date: 2026-05-06
- Usage: use one prompt per task, keep scope narrow, attach acceptance criteria.

## Pack A: PRD Closure Prompts

### A0) New Project Bootstrap

```text
Use docs/templates/universal-project-template.md as the master template.
Create a project-specific planning file and fill only:
- project snapshot
- discovery and PRD
- scope
- constraints
- open decisions
Rules:
- do not invent missing requirements
- mark unknown items as OPEN_DECISION
- do not finalize a major stack or styling choice without explicit user approval
- keep outputs concise and approval-ready
```

### A1) Roles Matrix Closure

```text
You are a product analyst. Using docs/prd/roles-security-audit-proposals.md, produce a final role-permission matrix for Owner/Manager/HR/Employee.
Constraints:
- no nested roles
- least privilege by default
- include edge-case approvals and owner override boundaries
Output:
- final table
- unresolved risks
- acceptance checklist
```

### A2) Attendance Rules Closure

```text
Using docs/prd/rules-state-workshop.md, finalize event transition rules and rejection codes.
Constraints:
- preserve anti-fraud priority
- avoid blocking valid employees on weak signals
Output:
- approved transition rules
- rejected alternatives and reasons
- concrete acceptance criteria
```

## Pack B: Architecture Prompts

### B1) Firestore Data Model

```text
Design Firestore collections and indexes for multi-tenant attendance SaaS.
Inputs:
- docs/prd/attendance-saas-prd-draft.md
- docs/prd/rules-state-workshop.md
- docs/architecture/attendance-saas-architecture-kickoff.md
Output:
- collection schema
- document examples
- index list
- tenancy isolation strategy
```

### B2) Verification Engine Design

```text
Design a server-side verification pipeline for attendance events.
Requirements:
- platform-specific checks (mobile/web)
- idempotency and duplicate prevention
- offline pending verification flow
- preserve approved rule locks exactly
Output:
- sequence diagram text
- function/module boundaries
- failure handling matrix
```

### B3) App Structure Design

```text
Design the repository and module structure for the project.
Inputs:
- docs/templates/universal-project-template.md
- project PRD
- agent constraints
- GitHub workflow baseline if repo/CI is in scope
Output:
- workspace layout
- module responsibilities
- shared package boundaries
- deferred decisions
```

### B4) Environment Contract Design

```text
Define the environment configuration contract for client, server, and deployment.
Constraints:
- no secrets in source control
- public config separated from server secrets
- fail-fast env validation
Output:
- env variable inventory
- file and secret ownership model
- CI validation checklist
```

### B5) Firestore Example Generator

```text
Using the approved data model, produce representative Firestore document examples.
Constraints:
- use placeholders only
- no production IDs or secrets
- include one example per critical collection
Output:
- example docs
- field notes
- guardrails against hardcoding
```

### B6) Contracts Blueprint

```text
Design the shared contracts and enums for the project.
Inputs:
- data model doc
- verification pipeline doc
- env contract doc
Constraints:
- no `any`
- shared runtime validation required
Output:
- enum inventory
- document contracts
- API input contracts
- validation strategy
```

### C0) Implementation Slice Planner

```text
Break the project into vertical implementation slices.
Constraints:
- foundations before breadth
- each slice needs done criteria
- avoid mixing unrelated work
Output:
- ordered slices
- blockers
- first recommended slice
```

## Pack C: Implementation Prompts

### C1) Feature Slice Build

```text
Implement [FEATURE_NAME] in small commits.
Rules:
- read docs/prd/agent-execution-constraints.md first
- do not invent requirements outside docs/prd/*
- do not modify unrelated files
- include tests
- include migration notes if data model changed
Output:
- changed files
- test results
- known limitations
```

### C2) Security Rules Build

```text
Implement Firebase security rules for tenant isolation and role enforcement.
Inputs:
- final roles matrix
- final data model
- docs/prd/agent-execution-constraints.md
Output:
- rules file
- explanation by role/action
- negative test cases
```

## Pack E: Agent Guardrails

### E1) Strict Non-Hallucination Mode

```text
Before implementation:
1) Read:
   - docs/prd/attendance-saas-prd-draft.md
   - docs/prd/agent-execution-constraints.md
   - docs/prd/integration-playbook.md
2) Confirm no OPEN_DECISION is required.
3) If ambiguity exists, stop and return OPEN_DECISION with 2-3 options.

Hard constraints:
- No `any` in app code
- No hardcoded keys/secrets/IDs
- No tenant data access without server-side tenant verification
- Server time is authoritative for attendance decisions
- No major framework/provider/styling decision without explicit user approval
```

## Pack D: QA Prompts

### D1) Edge Case Test Plan

```text
Create an edge-case test suite for attendance flow:
- offline capture
- duplicate attempts
- wrong device
- out of geofence
- stale sync
Output:
- test cases with expected state transitions
- priority labels
```

### D2) Release Readiness Checklist

```text
Produce go-live checklist for MVP attendance SaaS.
Include:
- performance KPIs
- security checks
- audit logging verification
- rollback plan
```

## Pack S: Internal Interface System

The visual source of truth now lives in:

- `docs/design/internal-neo-brutalist-ops.md`

Use that file when implementing UI surfaces.
It includes:

- design principles for the in-repo interface system
- reusable Expo + React Native Web + NativeWind component guidance
- motion and animation guardrails
- page-by-page completion expectations
- placeholder rules for unfinished screens

Keep this PRD prompt pack focused on agent collaboration, architecture, implementation, and QA prompts.
