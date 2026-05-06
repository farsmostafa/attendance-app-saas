# Agent Execution Constraints (Anti-Hallucination + Safety)

- Date: 2026-05-06
- Status: Active baseline — no code has been written yet
- Scope: all agents and contributors working on this project

## 1) Source of Truth Rule

- Product behavior must come from PRD files only.
- If a requirement is missing or ambiguous, do not invent behavior.
- Log ambiguity as `OPEN_DECISION` and stop implementation of that specific part until resolved.

## 1.1) Major Technical Decision Approval Rule

- The agent must not lock major technical choices from assumption alone.
- Explicit user approval is required before finalizing:
  - frontend framework changes
  - backend platform/provider changes
  - database/provider changes
  - hosting/deployment platform changes
  - design system or styling-system changes
  - auth provider changes
  - major state-management library choices
- If comparing options is useful, present them as options first.
- Do not treat a comparison example as an approved implementation decision.

## 1.2) Cost And Billing Approval Rule

- The project is currently `Spark-first` and free-first.
- The agent must not enable billing, upgrade Firebase to Blaze, deploy Cloud Functions, enable paid APIs, or turn on paid-risk enforcement without explicit user approval.
- If a task requires a paid or billing-gated resource, stop that specific task and return `COST_GATE_REQUIRED` with:
  - the exact resource needed
  - why the free path is insufficient
  - the safest free alternative, if one exists
- Current cost gate source of truth: `cost-gate-and-free-mvp-mode.md`.

## 2) No Hardcoded Secrets or Static Sensitive Data

- Never hardcode API keys, tokens, service-account JSON, or private URLs in source code.
- Never commit `.env` secrets.
- Use environment variables and secret managers only.
- Add `.env.example` with placeholder names, never real values.

## 3) No Hardcoded Tenant/Employee Data

- Never hardcode tenant IDs, employee IDs, branch IDs, or policy IDs in app logic.
- All IDs must come from authenticated context and database queries.
- Demo seeds must be isolated in dedicated seed scripts and disabled in production.

## 4) Type Safety Rules

- `any` is disallowed in application code.
- If a temporary escape hatch is unavoidable, use `unknown` + explicit narrowing and add a tracked TODO with owner/date.
- Runtime validation is required for external input (API payloads, query params, storage reads).

## 5) Data Access Rules

- All data reads/writes must be tenant-scoped server-side.
- Never trust client-sent tenantId without server verification.
- Security rules and backend checks must both enforce role + tenant boundaries.
- Ownership uniqueness constraints approved in PRD (for example tenant-scoped device ownership) must be enforced server-side, not assumed by client UI alone.

## 6) Time and Verification Integrity

- Use server time for authoritative attendance decisions.
- Keep client time as metadata only.
- Verification status must follow approved states: `PendingVerification`, `Final`, `Rejected`, `Adjusted`.

## 7) Configuration Discipline

- Branch geofence, BSSID lists, grace minutes, and timers must be policy-driven in DB/config.
- Do not place policy constants in UI source as final behavior.
- Use central config modules with typed schema.

## 8) Logging and Audit Requirements

- Every approval/rejection/override must generate immutable audit entries.
- All security-related rejects must include machine-readable reason codes.
- Never log secrets or full sensitive tokens.

## 9) Testing and Quality Gates

- No feature is complete without:
  - unit tests for core rule logic
  - integration tests for verification pipeline
  - negative tests for auth/role/tenant violations
- CI gates should fail on:
  - type errors
  - lint errors
  - failed tests
  - detected secret leakage

## 10) Change Management Rules

- Any change affecting business rules must update PRD docs in same PR.
- Any schema change must include migration notes and rollback notes.
- Any security rule change must include threat note and test updates.

## 11) Agent Prompt Guardrail Block (Reusable)

```text
Project guardrails:
- Do not invent requirements outside docs/prd/*
- Do not use `any`
- Do not hardcode keys, IDs, or secrets
- Enforce tenant scoping on all data access
- Use server time as source of truth
- Do not enable billing, Blaze, paid APIs, or deploy Cloud Functions without explicit approval
- Update docs when behavior changes
If blocked by ambiguity, return OPEN_DECISION with concrete options.
```
