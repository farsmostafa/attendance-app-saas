# External Connection Verification Gate

- Date: 2026-05-06
- Status: Required before any external system mutation — no connections verified from this repository

## 1) Purpose

- Prevent the agent from acting on the wrong Firebase, Vercel, GitHub, or design-handoff context.
- Ensure identity, target project, and environment are verified before any write action.

## 2) Systems Covered

- Firebase
- Vercel
- GitHub
- Internal UI handoff

## 3) Rule

- Never assume the current logged-in account or selected project is correct.
- Before any write action to an external system, perform a read-only verification pass first.
- If verification is incomplete, mark the task `BLOCKED_ENV`.

## 4) Verification Pass Requirements

### Firebase

- Confirm logged-in identity
- Confirm target Firebase project id for `dev`, `staging`, and `prod`
- Confirm Firestore database and rules target
- Confirm whether the current command points to emulator, dev, staging, or prod

### Vercel

- Confirm logged-in identity
- Confirm linked Vercel project name
- Confirm environment target: preview or production
- Confirm env var scope before any change

### GitHub

- Confirm authenticated GitHub identity
- Confirm target repository owner/name
- Confirm current branch and protected branch expectations
- Confirm whether the action is read-only or write-capable

### Internal UI Handoff

- Confirm the intended in-repo design document and component source
- Confirm no external generated HTML/CSS is being copied into runtime components

## 5) Mutation Gate

- Only after the verification pass succeeds may the agent:
  - create or update Firebase resources
  - deploy or change Vercel environments
  - push branches, open PRs, or modify GitHub Actions secrets
  - consume approved design decisions into repo design assets
- Paid or billing-gated resources have an additional gate:
  - do not enable Blaze
  - do not deploy Cloud Functions
  - do not enable paid APIs
  - do not enable paid-risk App Check enforcement
  - stop with `COST_GATE_REQUIRED` unless explicit approval is recorded

## 6) Required Evidence Before Risky Changes

- Record the verified target ids or names in the working notes or chat
- Explicitly state:
  - which account is active
  - which project/repo/environment is targeted
  - whether the action is reversible

## 7) Recommended Sequence

1. Verify identity
2. Verify target project/repo/environment
3. Verify action scope
4. Perform smallest safe write action
5. Re-verify resulting state

## 8) Examples

- Good:
  - verify Firebase project id is `attendance-dev` before deploying dev rules
- Bad:
  - assume the currently selected Firebase project is correct and deploy immediately

## 9) Operating Rule For This Project

- External connection verification must happen before:
  - Firebase initialization
  - Firestore rules deploy
  - Vercel project linking
  - GitHub Actions secret setup
  - Any environment variable write

## 10) External Systems Reference (Pending Verification)

**Important:** This project is at the zero-code documentation phase. No external connections have been verified from this repository. All references below are planned targets that must be verified before any implementation begins.

### Firebase

- Target Firebase project: `attendance-app-saas-2100-4e8e0` (must be verified)
- Billing posture: Spark-first/free-first
- Cloud Firestore: must be verified (location: `eur3`, edition: `standard`)
- Target Cloud Functions region: `europe-west1`
- Cloud Functions deployment: intentionally deferred behind the cost gate
- Firebase Authentication: Email/Password sign-in must be verified as enabled
- Firebase Web App: display name `Attendance SaaS Web` (must be verified)
- Remaining tasks:
  - Verify `.firebasrc` configuration
  - Verify `firebase.json`, `firestore.rules`, and `firestore.indexes.json` exist
  - App Check site key not yet configured
  - App Check enforcement requires separate approval after quota/cost review
  - Cloud Functions production deployment requires separate cost-gate approval
  - Native app registrations not yet created

### Vercel

- Target project: `attendance-app-saas` (must be verified)
- Target team: `farsdawoods-projects` (must be verified)
- Local workspace linking: not yet initialized
- Production deployment: not yet attempted — no code exists
- Environment variables: not yet configured
- Current caveats:
  - Vercel project settings currently show Node.js `24.x` override while the repo engine is `22.x`; must align before parity
  - Deployment protection should be enabled for generated deployment domains

### GitHub

- Target repository: `https://github.com/farsmostafa/attendance-app-saas` (must be verified)
- Visibility: `private`
- Local git repository: not yet initialized
- Remote linking: not yet attempted
