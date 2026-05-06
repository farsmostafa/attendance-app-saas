# Attendance SaaS Roadmap (Pre-Implementation to Launch)

- Date: 2026-05-06
- Status: Planning — all implementation phases at Not Started

## 0) Operating Rule (To Avoid Scope Mixing)

- If a topic is not required for the current gate, it is logged to the backlog and discussed in its planned phase.
- Priority order:
  1. PRD closure
  2. Architecture + data model
  3. Security + rules validation
  4. MVP implementation
  5. Stabilization and release

## 1) Current Phase: PRD Closure

- Status: Documentation complete. No code has been written.
- Goal: close all business rules, roles, states, and acceptance criteria.
- Inputs:
  - `attendance-saas-prd-draft.md`
  - `discovery-questionnaire.md`
  - `rules-state-workshop.md`
- Exit criteria:
  - no unresolved policy ambiguities
  - state model approved
  - roles matrix approved
  - audit/security baseline approved
  - agent constraints baseline approved

## 2) Current Phase: Architecture & Solution Design

- Status: Not Started — documentation phase only. No code has been written yet.
- Goal: translate approved PRD into implementation-ready technical design.
- Mandatory inputs:
  - `attendance-saas-prd-draft.md`
  - `roles-security-audit-proposals.md`
  - `agent-execution-constraints.md`
  - `integration-playbook.md`
  - `rules-state-workshop.md`
  - `docs/architecture/attendance-saas-architecture-kickoff.md`

## 3) Architecture & Solution Design Deliverables

- Deliverables:
  - system architecture diagram
  - Firestore data model
  - API/event contracts
  - branch policy evaluation strategy
  - offline sync design
- Exit criteria:
  - architecture review approved
  - data model and indexes reviewed
  - implementation plan split into milestones
  - integration playbook validated for `dev/staging/prod`

## 4) Implementation Roadmap (MVP)

### Milestone 1: Foundation

- Mono-repo/app setup (Expo + React Native Web)
- Firebase project setup:
  - Auth + Firestore on Spark-first/free-first baseline
  - Functions source scaffold only until cost gate approval
  - App Check scaffold only until site key, quota/cost review, and enforcement approval
- Tenant isolation baseline and security rules skeleton

### Milestone 2: Identity & Tenant Management

- Super Admin onboarding flow
- Company creation (manual + coupon signup)
- Role assignment and permission middleware

### Milestone 3: Attendance Engine

- Check-in/out flow by shift
- Verification pipeline by platform
- Auto check-out logic
- Overtime and late/early computations

### Milestone 4: Requests & Overrides

- Device change workflow
- Manual attendance adjustment workflow
- Owner override flow with mandatory reason
- Audit logging for all approvals/rejections/overrides

### Milestone 5: Reports & Operations

- Attendance reports + filters + export
- Company holiday management
- Branch/policy management UI
- Admin monitoring dashboard

### Milestone 6: Hardening

- Offline sync conflict handling
- Anti-fraud rule tuning
- Load/performance tuning
- Error budget and observability

## 5) QA & Release Readiness

- Test layers:
  - unit tests (rules and calculators)
  - integration tests (attendance event pipeline)
  - e2e tests (web/mobile happy and edge paths)
- Security checks:
  - auth and authorization coverage
  - App Check enforcement only after cost gate approval
  - audit trail integrity
- Exit criteria:
  - critical bugs = 0
  - KPI targets met or accepted with explicit waiver

## 6) Go-Live and Post-Launch

- Staged rollout:
  - internal pilot
  - selected tenant pilot
  - gradual production rollout
- Post-launch:
  - incident response runbook
  - weekly KPI review
  - backlog for phase-2 features:
    - billing
    - selfie/biometric
    - holiday work
    - payroll and compensation module

## 6.1) Planned Phase-2 Expansion

- Payroll & compensation operations:
  - salary structures
  - bonuses and incentives
  - deductions and penalties
  - overtime compensation policies
  - payroll closing workflow
  - payroll reports and export-ready outputs
- Important scope rule:
  - payroll is intentionally deferred until the attendance MVP is stable
  - payroll should be implemented as a separate module on top of the attendance truth model, not mixed into the current MVP scope

## 7) Prompt Workflow (Agent Collaboration)

- `Prompt Pack A` PRD prompts:
  - close one section at a time (roles, rules, audit, reports)
- `Prompt Pack B` design prompts:
  - data model, API contracts, security rules
- `Prompt Pack C` build prompts:
  - per milestone implementation tasks with acceptance checks
- `Prompt Pack D` QA prompts:
  - generate edge-case test suites and failure scenarios
- Source file: `prompt-packs.md`

## 8) Immediate Next Gate

- All architecture baseline docs have been created as documentation only.
- No code has been written yet. All implementation slices are at "Not Started" status.
- Repository scaffold, shared contracts, auth foundation, and all feature code must be implemented from scratch.
- The project is currently at the zero-code documentation phase.
- Next step:
  - Begin with `Slice 1`: Workspace And Tooling Foundation
  - Follow slice order as defined in `attendance-saas-implementation-slices.md`
  - Do not start a later slice by bypassing missing foundations from earlier slices
- External connection verification must pass before any Firebase/Vercel/GitHub mutation work.
- Design note:
  - The UI direction is owned by the in-repo `docs/design/internal-neo-brutalist-ops.md` design system with page shells, component primitives, RTL/LTR rules, and motion guardrails
- Cost-gate overlay:
  - The project remains Spark-first/free-first
  - Do not deploy Firebase Functions or enable paid-risk App Check enforcement without explicit approval
