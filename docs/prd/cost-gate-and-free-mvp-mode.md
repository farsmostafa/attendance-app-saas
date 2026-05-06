# Cost Gate And Free MVP Mode

- Date: 2026-05-06
- Status: Approved guardrail — not implemented
- Owner: Product/Engineering

## 1) Purpose

- Keep the project safe from accidental paid-resource activation.
- Make the free/Spark MVP tradeoff explicit for every future agent.
- Prevent the codebase from claiming production-grade security before the trusted backend is actually deployed.

## 2) Approved Decision

- Phase-1 remains `Spark-first` and free-first until explicit approval is given.
- Do not upgrade the Firebase project to `Blaze`.
- Do not deploy Cloud Functions to production yet.
- Do not enable or enforce any paid-risk service without a separate explicit approval.
- Keep Cloud Functions source code in the repository as the production-trusted path, but treat deployed functions as deferred.

## 3) Why Cloud Functions Matters

Cloud Functions are not just an extra security check. In this product, they are the trusted backend layer for sensitive actions:

- creating Auth users for employees
- resolving tenant membership safely
- binding and changing employee devices
- submitting and finalizing attendance events
- approving or rejecting requests
- applying Owner override
- writing immutable audit logs
- running scheduled auto-checkout jobs

Without deployed Cloud Functions, the live web app cannot honestly be considered fully production-secure for attendance integrity.

## 4) Free/Spark MVP Consequence

The free MVP may still continue, but it must be labeled correctly:

- Allowed:
  - UI development
  - local function/emulator development
  - Firebase Auth Email/Password
  - Firestore schema/rules planning
  - Vercel static web deployment
  - GitHub source control
  - demo/local flows that do not pretend to be production-secure
- Not allowed without approval:
  - Firebase Blaze upgrade
  - Cloud Functions production deployment
  - Cloud Scheduler-backed production jobs
  - SMS/phone authentication
  - paid-risk App Check enforcement or paid reCAPTCHA usage
  - any paid Google Cloud API/resource

## 5) App Check Decision

- App Check remains part of the approved security design.
- Web App Check is currently `unconfigured` by design.
- Do not enable App Check enforcement until:
  - a real site key is configured,
  - cost/quota impact is reviewed,
  - production traffic impact is checked,
  - explicit approval is given.
- The web attendance capture UI may remain blocked or warning-gated until App Check is configured.

## 6) Implementation Rule For Agents

Agents must follow this rule before any cloud mutation:

```text
Cost gate:
- Do not enable Blaze.
- Do not deploy Cloud Functions.
- Do not enable paid APIs or paid-risk enforcement.
- Do not configure billing-related resources.
- If the task requires one of these, stop and return COST_GATE_REQUIRED with exact reason.
```

Client runtime guard:

- `EXPO_PUBLIC_BACKEND_MODE=functions_deferred` is the default free/Spark mode.
- `EXPO_PUBLIC_BACKEND_MODE=functions_live` is allowed only after explicit cost-gate approval and deployed Cloud Functions.
- In deferred mode, the web console must show a clear Spark/free notice and block trusted backend actions instead of failing with ambiguous callable errors.

## 7) Production Path Later

When there is a real customer or explicit approval to attach billing:

1. Upgrade Firebase to Blaze intentionally.
2. Re-run external connection verification.
3. Deploy Cloud Functions to the approved region.
4. Enable App Check with monitored enforcement.
5. Add budget alerts before traffic.
6. Re-test attendance, requests, audit, and scheduler paths end-to-end.

## 8) Current Project Status Under This Gate

- This project is at the zero-code documentation phase. No code has been written yet.
- External systems (Firebase, Vercel, GitHub) must be verified before any implementation begins.
- All status references below are planned targets, not confirmed current states.
- Firebase project: must be verified on Spark plan.
- Firestore: must be verified as created.
- Auth Email/Password: must be verified as enabled.
- Vercel: no deployment has been attempted from this repository.
- GitHub: no code has been pushed from this repository.
- Cloud Functions: not yet implemented, production deployment deferred.
- App Check site key: not yet configured.

## 9) Official References

- Firebase pricing plans: `https://firebase.google.com/docs/projects/billing/firebase-pricing-plans`
- Firebase pricing table: `https://firebase.google.com/pricing`
- Firebase App Check for web with reCAPTCHA Enterprise: `https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider`
