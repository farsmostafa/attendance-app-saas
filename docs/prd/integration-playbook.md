# Integration Playbook (Firebase + Vercel + GitHub + Internal UI)

- Date: 2026-05-06
- Status: Planned (execute during implementation phase) — no code has been written yet

## 1) Purpose

- Define how agents connect platform services without guesswork.
- Ensure environment setup is repeatable, secure, and auditable.
- Include source control and CI workflow expectations from day one.

## 2) Environments

- `dev`: daily feature work
- `staging`: pre-release validation
- `prod`: live tenants

Rule:

- No direct development on `prod`.
- All secrets isolated per environment.

## 3) Firebase Integration Baseline

### Services in scope

- Firebase Auth
- Firestore
- Cloud Functions source code, with production deployment deferred behind the cost gate
- App Check, with enforcement deferred until site key, quota/cost review, and explicit approval
- Optional later: Cloud Messaging / Storage

### Required setup tasks

1. Create separate Firebase projects (`dev/staging/prod`).
2. Enable Auth Email/Password.
3. Create Firestore with security rules baseline.
4. Configure App Check:
   - Web: reCAPTCHA provider
   - Mobile: platform app attestation providers
   - Enforcement requires explicit approval after cost/quota review.
5. Define indexes and quotas monitoring.
6. Configure CI deploy targets per environment.
7. Deploy Cloud Functions only after the cost gate is approved.

## 4) Vercel Integration Baseline

1. Create separate Vercel environments (`Preview/Production`).
2. Bind environment variables by environment only.
3. Disable exposure of secret env vars to client bundles.
4. Enforce branch-based deployment policy.
5. Add health endpoint and deployment smoke checks.

## 5) Internal UI Workflow Baseline

1. The app UI is implemented from in-repo tokens, primitives, and screen contracts.
2. Store approved design tokens and component specs in repo docs before broad UI implementation.
3. Keep design decisions in repo docs before UI implementation.
4. Any design change affecting behavior must be reflected in PRD/design spec.

## 6) GitHub Workflow Baseline

1. GitHub is the source control and review system for implementation work.
2. Default branch should be protected.
3. All feature work should land through pull requests, not direct pushes to protected branches.
4. Required PR checks should include:
   - typecheck
   - lint
   - tests
   - secret scanning
   - env contract validation
5. GitHub Actions should orchestrate CI validation for `dev` and `staging` workflows.
6. Repository secrets must live in GitHub Actions secrets or connected platform secret stores, never in source code.

## 7) Environment and Secret Rules

- Store secrets in platform secret managers only.
- Never paste secrets in chat/logs/commits.
- Keep `.env.example` updated with variable names only.
- Add secret scanning in CI.

## 8) Agent Execution Flow Per Feature

1. Read PRD + constraints docs first.
2. Confirm target environment (`dev` by default).
3. Implement feature with tenant-safe data access.
4. Run tests and security checks.
5. Update docs if behavior/schema changed.
6. Open PR with explicit checklist results.

## 9) Mandatory Reference Files Before Any Implementation

- `attendance-saas-prd-draft.md`
- `rules-state-workshop.md`
- `roles-security-audit-proposals.md`
- `agent-execution-constraints.md`
- `cost-gate-and-free-mvp-mode.md`
- `external-connection-verification-gate.md` before any cloud or repository mutation

## 10) Blocker Protocol

- If required cloud credential/config is missing:
  - mark task as `BLOCKED_ENV`
  - list missing items exactly
  - proceed with local-safe work only (tests/docs/refactor)

## 11) Current Project Snapshot (2026-05-02)

### GitHub

- Repository: `farsmostafa/attendance-app-saas`
- Remote: `origin`
- Branch pushed: `main`

### Vercel

- Scope: `farsdawoods-projects`
- Project: `attendance-app-saas`
- Workspace link: complete
- Production deployment:
  - deployment URL: `https://attendance-app-saas-bczaclnvd-farsdawoods-projects.vercel.app`
  - production alias: `https://attendance-app-saas-iota.vercel.app`
  - latest known ready deployment: `dpl_GDemCeuNc6tufVB4BXkvj327JZL3`
- Production and Development `EXPO_PUBLIC_*` environment variables are configured
- Preview env setup is pending until the Vercel project is connected to the Git repository
- Deployment note:
  - local `npm run check` and `npm run build:web` pass after the Spark/free runtime guard
  - 2026-05-03 deployment block was caused by an invalid Git author email and was fixed by setting Git email to `farsking2100701@gmail.com`
  - Linux Vercel build then required the `lightningcss-linux-x64-gnu` optional package, now locked explicitly
  - production deployment is now `Ready` again on the main alias
  - a direct static-directory deploy attempt created a separate Vercel project named `dist`; it was removed on 2026-05-03 after explicit cleanup approval
  - Vercel dashboard thumbnails may show `Forbidden`/`Unauthorized` for generated deployment domains because deployment protection is enabled for generated domains
  - production alias `https://attendance-app-saas-iota.vercel.app` returns `200 OK`; generated deployment URLs are intentionally protected
  - Vercel currently reports project Node.js version override as `24.x` while the repo engine is `22.x`; recommended follow-up is aligning the Vercel project setting to `22.x` unless a future stack decision approves Node 24

### Firebase

- Account: `farsking2100701@gmail.com`
- Firebase project: `attendance-app-saas-2100-4e8e0`
- Current billing posture: Spark-first/free-first
- Cloud Firestore API: enabled
- Firestore default database:
  - location: `eur3`
  - edition: `standard`
- Project functions region target: `europe-west1`
- Cloud Functions production deployment: intentionally deferred by cost gate
- Firebase Authentication:
  - Email/Password enabled
  - Email link disabled
  - Spark/free client UI supports direct sign-in, sign-out, and password setup/reset email for manually created test users
- Web App:
  - display name: `Attendance SaaS Web`
  - app id: `1:1059955879556:web:104604461d08bc1c595cd1`
- Local Firebase files:
  - `.firebaserc`
  - `firebase.json`
  - `firestore.rules`
  - `firestore.indexes.json`
- Local env bootstrap:
  - `.env.local` generated with real public Firebase config
  - `EXPO_PUBLIC_BACKEND_MODE` defaults to `functions_deferred` for Spark/free mode
- Remaining setup blockers:
  - App Check web site key still needs configuration
  - App Check enforcement requires separate cost/quota review and explicit approval
  - Cloud Functions deployment requires explicit cost-gate approval
  - Official API-based Auth initialization hit `BILLING_NOT_ENABLED`, so Spark-friendly Auth setup depended on enabling Email/Password from Firebase Console
  - Native app registrations still need bundle/package identifiers

### Local Verification

- `npm run check`: passing as of 2026-05-03.
- `npm run build:web`: passing as of 2026-05-03.
- Vercel production build: passing as of 2026-05-03.
- Monorepo note: Expo Router/Babel must be resolvable from the workspace root during web export, so root-level build dependencies are intentionally present for stable Vercel builds.
- Runtime note:
  - root Node runtime is pinned to `22.x` to avoid accidental Vercel major-version upgrades during static web builds.
  - Vercel project settings currently override Node to `24.x`; this does not block the current deployment, but should be aligned to `22.x` before relying on CI/deploy parity.
- Cleanup note:
  - generated local artifacts `apps/client/dist`, `.vercel/output`, `.cache-tarballs`, `.npm-cache`, and `firebase-debug.log` were removed after deployment verification
  - local `node_modules` folders remain intentionally ignored and are not cleanup targets because the workspace depends on them for local builds/tests
