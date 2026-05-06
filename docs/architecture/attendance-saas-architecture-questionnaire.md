# Attendance SaaS Architecture Questionnaire And Baseline Notes

- Date: 2026-05-02
- Purpose: close technical decisions without reopening approved product rules
- Status: baseline answers recorded, remaining changes require architecture review

## 1) App Structure

- Baseline:
  - one Expo client app plus separate Firebase functions app and shared packages
- Shared modules:
  - domain rules, contracts, config, UI primitives
- Platform-specific modules:
  - location, BSSID access, App Check bootstrap, offline queue adapters

## 2) Firestore Design

- Baseline:
  - tenant-rooted subcollections under `/tenants/{tenantId}`
- High-query collections from day one:
  - `assignedShifts`
  - `attendanceSessions`
  - `requests`
  - `auditEntries`
- Append-only:
  - `attendanceEvents`
  - `auditEntries`
  - request timeline entries

## 3) Backend Functions

- Production-trusted mode must go through Cloud Functions:
  - attendance event submission and finalization
  - request approvals/rejections
  - owner override
  - audit append
- Must always validate server-side:
  - tenant membership
  - shift existence
  - duplicate window
  - invalid sequence
  - platform verification policy
- Required background jobs:
  - auto check-out scan
  - request timeout/escalation later if needed
- Cost gate:
  - Cloud Functions production deployment is deferred while the project remains Spark-first/free-first
  - local/emulator/source-code foundations may continue
  - no live deployment should claim full production attendance integrity until the trusted backend is deployed

## 4) Offline And Sync

- Baseline storage:
  - local SQLite queue on client
- Retry:
  - queued events retried on connectivity recovery
- Deduplication:
  - deterministic `idempotencyKey` per captured event

## 5) Security And Environments

- Baseline:
  - central typed env contract for client and functions
- Per-environment Firebase setup:
  - Auth, Firestore, App Check, Functions targets
- Mandatory CI checks:
  - typecheck, lint, tests, secret scanning, env schema validation

## 6) UI And Design System

- First token categories:
  - color, spacing, typography, radius, elevation, motion
- Theme baseline:
  - light mode + dark mode + RTL-aware primitives
- First admin screens to design:
  - branches
  - employees
  - shift assignment
  - policies
  - requests dashboard
