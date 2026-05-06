# Attendance SaaS Repo Scaffold Plan (Baseline v1.0)

- Date: 2026-05-06
- Status: Design spec — not implemented

## 1) Goal

- Turn the approved architecture into a clean repository skeleton without leaking secrets or inventing business behavior.

## 2) Scaffold Order

### Phase A: Workspace Foundation

- Create root workspace config.
- Add strict TypeScript base config.
- Add shared lint and formatting config.
- Add `.env.example` placeholders only.
- Add CI placeholder workflow definitions.

### Phase B: Client App Shell

- Create `apps/client` with Expo + web support.
- Add route groups for:
  - auth
  - attendance
  - requests
  - admin
- Add providers for:
  - auth
  - query client
  - i18n
  - theme

### Phase C: Functions App Shell

- Create `apps/functions` for Firebase Functions.
- Add entrypoints for:
  - attendance submission
  - request workflows
  - audit writes
  - scheduled auto-checkout

### Phase D: Shared Packages

- Create `packages/domain`
- Create `packages/contracts`
- Create `packages/config`
- Create `packages/ui`
- Create `packages/testing`

### Phase E: CI And Deployment Hooks

- Add GitHub Actions workflow skeletons.
- Add environment validation scripts.
- Add typecheck/lint/test scripts at workspace root.

## 3) First Files To Exist

- `package.json`
- `tsconfig.base.json`
- `.gitignore`
- `.env.example`
- `apps/client/package.json`
- `apps/functions/package.json`
- `packages/domain/package.json`
- `packages/contracts/package.json`
- `packages/config/package.json`
- `.github/workflows/ci.yml`

## 4) Guardrails During Scaffold

- No Firebase secret values in repo.
- No production project IDs in scaffolded files.
- No temporary `any`.
- No fake business policies hardcoded into UI.
- No direct client write paths for authoritative attendance decisions.

## 5) Recommended First Shared Contracts

- attendance event payload schema
- attendance session schema
- request schema
- policy schema
- environment schema

## 6) Recommended First Shared Domain Modules

- reason code enums
- attendance verification state enums
- late/early/overtime calculators
- sequence validation helpers
- session projection helpers

## 7) GitHub Integration Baseline

- Repository hosted on GitHub.
- Protect default branch.
- Require pull requests for merge.
- Require CI checks before merge.
- Keep issue and PR templates in repo for consistency.

## 8) Exit Criteria

- Workspace installs cleanly.
- Typecheck runs cleanly.
- Env schema validates.
- CI scaffold exists.
- Repo structure matches architecture baseline.
