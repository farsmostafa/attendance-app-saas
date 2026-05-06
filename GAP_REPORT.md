# Gap Report — Attendance SaaS Architecture Audit

- Date: 2026-05-06
- Status: Phase 0 documentation gaps closed
- Source: Gap analysis from 2026-05-06 architecture audit

---

## Critical Gaps (Phase 0)

| #   | Document                                  | Status       | File Path                                                      | Resolved Date |
| --- | ----------------------------------------- | ------------ | -------------------------------------------------------------- | ------------- |
| 1   | Error Handling & Resilience Strategy      | **Resolved** | `docs/architecture/attendance-saas-error-handling-strategy.md` | 2026-05-06    |
| 2   | i18n & RTL Implementation Specification   | **Resolved** | `docs/architecture/attendance-saas-i18n-rtl-spec.md`           | 2026-05-06    |
| 3   | State Management Architecture             | **Resolved** | `docs/architecture/attendance-saas-state-management.md`        | 2026-05-06    |
| 4   | Timezone & Multi-Day Shift Specification  | **Resolved** | `docs/architecture/attendance-saas-timezone-shift-spec.md`     | 2026-05-06    |
| 5   | Rate Limiting & Abuse Prevention Spec     | **Resolved** | `docs/architecture/attendance-saas-rate-limiting-spec.md`      | 2026-05-06    |
| 6   | Domain Calculator Algorithm Specification | **Resolved** | `docs/architecture/attendance-saas-calculator-algorithms.md`   | 2026-05-06    |

### Resolution Summary

- **All 6 critical documentation gaps identified in the architecture audit have been resolved.**
- Each document contains concrete decisions with no TODOs or TBDs.
- Documents cross-reference each other where behavior overlaps.
- All documents are aligned with existing PRD and architecture docs.

### Notes

#### 1. Error Handling & Resilience Strategy

- Defines 7 error categories (`NET_`, `AUTH_`, `VAL_`, `POL_`, `SVC_`, `PERM_`, `DEV_`)
- Specifies retry policies per error type (exponential backoff, max attempts)
- Documents offline queue conflict resolution beyond "reject if >24h"
- Includes complete error code reference table with Arabic/English messages
- Defines silent failure detection via heartbeat mechanism

#### 2. i18n & RTL Implementation Specification

- Defines translation file structure with 6 locale bundles per language
- Specifies ICU message format for Arabic's 6 plural forms
- Mandates logical CSS properties only (no physical left/right)
- Documents icon mirroring rules (directional vs object icons)
- Specifies mixed-direction content handling using `unicode-bidi: isolate`
- Defines DataTable column alignment rules per content type in RTL
- Specifies font loading strategy: Cairo (Arabic), Inter (English)

#### 3. State Management Architecture

- Decides: React Query v5 for server state, Zustand v4 for client state
- Defines query key patterns for all data categories
- Specifies cache times and stale times per query type
- Documents optimistic update patterns with rollback code
- Defines offline queue architecture with sync triggers
- Documents web queue limitations (AsyncStorage, no transactions)
- Provides state location decision tree

#### 4. Timezone & Multi-Day Shift Specification

- Mandates: all timestamps stored in UTC, timezone from branch document
- Defines 11 approved IANA timezones for Phase 1
- Documents multi-day night shift mechanics (22:00 → 06:00)
- Handles DST spring-forward (lost hour) and fall-back (repeated hour)
- Documents cross-timezone employee travel resolution
- Specifies duplicate window behavior across midnight and DST
- Includes comprehensive test cases for each scenario

#### 5. Rate Limiting & Abuse Prevention Spec

- Defines per-endpoint rate limits with concrete thresholds
- Documents Firestore-based token bucket implementation
- Specifies GPS spoof detection (mock location, impossible speed > 200 km/h)
- Documents BSSID spoof detection and MAC randomization handling
- Defines lock escalation: 3 failures → 30 min → 1 hour → 24 hours → Owner unlock
- Includes abuse prevention for "check-in from home", "buddy punching", "time manipulation"

#### 6. Domain Calculator Algorithm Specification

- Provides exact formulas for all 4 metrics using exact-minute precision
- Documents grace period as buffer zone (not deduction)
- Handles open sessions, auto-checkout, and adjusted session recalculation
- Provides combined calculation function with TypeScript implementation
- Documents DST-aware calculations (UTC-based, naturally correct)
- Includes comprehensive test matrix with 20+ test cases

---

## Remaining Gaps (Not Phase 0)

The following gaps were identified in the architecture audit but are **not required for Phase 0**. They should be addressed during the phases specified in the Implementation Master Plan:

| Gap                                                 | Priority | Target Phase             | Notes                                                        |
| --------------------------------------------------- | -------- | ------------------------ | ------------------------------------------------------------ |
| Push Notification Strategy                          | HIGH     | Phase 7                  | FCM setup, triggers, preferences, delivery                   |
| Testing Strategy                                    | HIGH     | Phase 1                  | Coverage targets, mocking, emulator tests, E2E scope         |
| Deployment & CI/CD Pipeline Spec                    | HIGH     | Phase 2                  | Vercel config, Functions deployment, env promotion, rollback |
| Data Retention & Deletion Policy                    | HIGH     | Phase 7                  | GDPR compliance, tenant deletion, archival                   |
| Company Setup Wizard / First-Time Tenant Onboarding | MEDIUM   | Phase 8                  | Guided flow for new tenants                                  |
| Responsive Breakpoint & Data-Table Specification    | MEDIUM   | Phase 4                  | Breakpoints, table patterns, pagination, sorting             |
| Performance & Scalability Spec                      | MEDIUM   | Phase 6                  | Expected scale, index cost analysis, query budgets           |
| Disaster Recovery & Backup Strategy                 | MEDIUM   | Phase 7                  | Firestore backup, data portability, incident runbook         |
| Accessibility (a11y) Specification                  | MEDIUM   | Phase 4                  | WCAG level, keyboard nav, screen reader support              |
| Billing Forward-Compatibility Design                | LOW      | Phase 2 (forward-compat) | Schema预留, webhook architecture, usage metering path        |
| Observability & Metrics Spec                        | LOW      | Phase 7                  | Sentry integration, business KPI dashboards, alerts          |
