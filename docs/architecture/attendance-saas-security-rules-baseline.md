# Attendance SaaS Security Rules Baseline

- Date: 2026-05-06
- Status: Not Started — documentation only

## 1) Current Decision

The MVP Firestore security rule posture is deny-by-default:

```text
allow read, write: if false;
```

This is intentional, not a placeholder.

## 2) Why This Is Correct For The Current Architecture

- The client app must not read or write tenant data directly from Firestore.
- All sensitive data paths currently go through trusted Cloud Functions/Admin SDK code.
- Cloud Functions enforce tenant ownership, role permissions, audit logging, and server timestamps together.
- Direct client Firestore access would bypass too much of the current security model.

## 3) What This Protects

- Cross-tenant reads
- Cross-tenant writes
- Accidental public tenant data exposure
- Client-side writes to audit records
- Client-side writes to attendance sessions/events
- Client-side mutation of employee, branch, policy, holiday, and request records

## 4) Permission Enforcement Location

Planned permission enforcement locations:

- Domain permission helpers in `packages/domain/src/permissions.ts`
- Callable function guards in `apps/functions/src/shared/auth-context.ts`
- Feature-specific callable validation in `apps/functions/src/**`
- Firestore rules as the final direct-client deny wall

## 5) Test Coverage (Planned)

Guard tests must verify:

- `firebase.json` points to `firestore.rules`
- `firestore.rules` keeps the catch-all deny rule
- no accidental direct-client allow statements are introduced
- role permission tests cover approved MVP role boundaries

## 6) Future Change Gate

If the project later needs direct Firestore client reads, this baseline must be replaced with scoped emulator-tested rules.

Before allowing any direct Firestore access:

- write a rules design doc first
- define allowed paths explicitly
- add Firebase Emulator rules tests
- prove tenant isolation with positive and negative tests
- prove role scope with Owner, Manager, HR, Employee, and cross-tenant cases
- keep audit-sensitive writes server-only

Until that future gate is approved, deny-by-default remains the correct MVP posture.
