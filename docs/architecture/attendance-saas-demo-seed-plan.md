# Attendance SaaS Demo Seed Plan

- Date: 2026-05-06
- Status: Design spec — not implemented

## 1) Purpose

Create a safe demo data path before design polish and before any production tenant pilot.

The seed path is intentionally local and deterministic. It does not write to Firebase by itself.

## 2) Planned Output Location

The demo seed generator should be created at:

- `packages/testing/src/demo-seed.ts`

It can be printed as JSON with:

```bash
npm run seed:demo:print
```

## 3) Planned Seed Contents

- One active tenant
- Owner, HR, Manager, and Employee auth-user placeholders
- Tenant membership documents
- One active branch with geofence
- Two active Wi-Fi nodes/BSSID values
- Employee records
- One completed assigned shift
- Attendance policy using approved MVP defaults
- One holiday
- Check-in and check-out attendance events
- One finalized attendance session
- One pending device-change request
- One request timeline entry
- One audit entry

## 4) Safety Rules

- All identifiers are fake deterministic demo identifiers.
- All emails use `example.com`.
- The script validates against current contracts before printing.
- The script does not create Firebase Auth users.
- The script does not write to Firestore.
- Any future write/import tool must require an explicit target:
  - `emulator`
  - `dev`
  - `staging`
  - `prod`

## 5) Why This Is Useful Now

- The UI can be tested against realistic records once an import target exists.
- UI work can reference realistic states without inventing product data.
- Future emulator tests can use the same deterministic dataset.
- Pilot setup can be rehearsed before touching real customer data.

## 6) Future Import Gate

Before adding a write-capable importer:

- confirm target environment
- confirm Firebase account and project id
- require `--target emulator|dev|staging|prod`
- default to emulator only
- print a dry-run summary first
- never import to production without explicit approval
- never include secrets or real customer data
