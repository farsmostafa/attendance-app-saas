# Attendance SaaS Environment Config Contract (Baseline v1.0)

- Date: 2026-05-06
- Status: Design spec — not implemented

## 1) Environment Mapping
- Local development maps to `dev`.
- Vercel Preview maps to `staging`.
- Vercel Production maps to `prod`.
- Firebase projects must exist separately for `dev`, `staging`, and `prod`.

## 2) Public Client Variables
- These are safe to ship to the client bundle.
- Naming rule: use `EXPO_PUBLIC_` prefix.

### Required
- `EXPO_PUBLIC_APP_ENV`
- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`
- `EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID` optional on native
- `EXPO_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY`
- `EXPO_PUBLIC_DEFAULT_LOCALE`

### Allowed Optional Non-Secrets
- `EXPO_PUBLIC_APP_NAME`
- `EXPO_PUBLIC_SUPPORT_EMAIL`
- `EXPO_PUBLIC_SENTRY_ENVIRONMENT` only if monitoring is adopted later

## 3) Server-Side Variables And Secrets
- These must never be shipped in the client bundle.
- Store them in Firebase secret management or Vercel server environment only.

### Expected Server Config
- `APP_ENV`
- `AUDIT_LOG_LEVEL`
- `INTERNAL_API_BASE_URL` if internal HTTP functions are used later

### Expected Secrets
- `FIREBASE_ADMIN_SERVICE_ACCOUNT` for local tooling only, never committed
- `RECAPTCHA_ENTERPRISE_SECRET` if server-side assessment is introduced
- `SENTRY_DSN` only if monitoring is enabled

## 4) Files And Ownership
- `.env.example`
  - placeholder names only
- `.env.local`
  - developer machine overrides, gitignored
- `.env.development`
  - non-secret local defaults if needed
- Secrets in real deployments
  - managed by Vercel/Firebase dashboards or CLI secret tools

## 5) What Must Not Live In Env
- Tenant attendance policies
- Allowed BSSID lists
- Geofence radii
- Employee shift rules
- Role permissions
- Feature behavior that belongs to business policy

## 6) Runtime Validation Rule
- All environment values must be parsed through one typed schema module.
- Boot should fail fast if a required variable is missing or malformed.
- Never access raw `process.env` all over the codebase.

## 7) Deployment Contract
- `dev`
  - local app + local emulator or dev Firebase project
- `staging`
  - preview builds + staging Firebase project
- `prod`
  - production deploys + prod Firebase project

## 8) CI Requirements
- Secret scanning enabled
- Typecheck required
- Lint required
- Test suite required
- Env schema validation required before build

## 9) Guardrails
- No secret values in source code examples.
- No environment-specific logic scattered in feature modules.
- One central environment loader per runtime:
  - client loader
  - functions loader
