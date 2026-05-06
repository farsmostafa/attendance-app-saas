# Attendance SaaS PRD (v1.0)

- Date: 2026-05-06
- Status: Approved design spec — not implemented
- Owner: Product/Engineering

## 1) Product Vision

Build a multi-tenant Attendance SaaS product for multiple companies and branches, focused on anti-fraud attendance verification, policy flexibility per company, and future extensibility.

## 2) Problem Statement (Confirmed)

- Employees can fake attendance remotely ("attendance from home").
- Need trusted attendance signals tied to company branch boundaries and approved network policies.
- Need one assigned device per employee to reduce credential sharing.

## 3) Success Definition (Current)

- Phase-1 success: all defined core functions work reliably end-to-end.
- Architecture and codebase must be extensible for future features.
- Commercial KPIs can be added later when the product is marketed externally.
- Initial measurable targets for phase-1:
  - Attendance event processing success rate >= 99.5%.
  - P95 attendance action response time <= 2.0 seconds.
  - Failed verification false-positive rate <= 1.0% (after policy tuning period).
  - Monthly platform availability target >= 99.9% for core attendance endpoints.
  - Critical security incidents affecting attendance integrity = 0.

## 4) Product Scope (Phase-1)

### In Scope

- Multi-tenant SaaS with strict tenant data isolation.
- Company can have multiple branches.
- Roles inside company: Owner, Manager, HR, Employee.
- Authentication: Email + Password.
- Employee onboarding path:
  - Owner or HR creates the employee record and corresponding Auth user up front
  - system sends the first-password setup email automatically
  - employee completes first login from the intended device, then device binding happens
- One-device binding per employee (bound on first login).
- Device-change via request workflow and approval.
  - Design note: approved device-change requests should reserve the next device in `pending_reset` until the employee completes first login on that device.
- Attendance policy is configurable per company (not hardcoded globally).
- Web + mobile access using Expo + React Native Web.
- Firebase backend + Vercel deployment.
- Arabic + English support.

### Out of Scope (Phase-1)

- In-product billing/subscription management (invoices, plans, payment gateways).
- Biometric/face attendance.
- Mandatory selfie verification.
- OTP login in phase-1.
- Payroll administration in phase-1:
  - salary structures
  - bonuses
  - deductions
  - monthly payroll closing
  - payroll exports/integrations

### Deferred To Phase-2

- Payroll and compensation operations module:
  - employee salary structures
  - fixed and variable allowances
  - bonuses and incentives
  - deductions and penalties
  - overtime compensation rules
  - payroll closing cycle
  - payroll reports and export-ready outputs
  - optional later payroll/accounting integrations

## 5) Tenant & Admin Model (Confirmed)

- Super Admin exists (platform owner / service seller).
- Company-level admin exists (Owner/Admin of tenant).
- Role-account bootstrap path:
  - Super Admin creates the initial tenant `Owner` account.
  - Tenant `Owner` can create `HR`, `Manager`, and `Employee` accounts.
  - `HR` can create `Employee` accounts only.
  - `Manager` cannot create role accounts in MVP.
- Company onboarding:
  - Option A: created manually by Super Admin.
  - Option B: company self-signup with coupon issued by Super Admin.
- Billing flow for phase-1 remains external/manual (outside app).

## 6) Attendance Policy Engine (Current decisions)

- Policies must be tenant-configurable (company-level settings).
- Employee can have shift definitions in employee profile.
- Shift timing can be at any time in 24h.
- Attendance cycle is one check-in/check-out pair per shift.
- Weekly off can differ per employee.
- Company holidays can be added by authorized role and must block attendance for that day.
- Manual attendance adjustment is allowed through request + approval flow.
  - Design note:
    - MVP payload should be conservative and only allow requested `checkInAt` and/or `checkOutAt`
    - final `workedMinutes`, `lateMinutes`, `earlyLeaveMinutes`, and `overtimeMinutes` must remain server-recomputed only
- Offline attendance capture is desired; sync to database when internet is back.
- Offline attendance events are stored as Pending Verification until server-side sync and policy validation complete.
- Offline max age for sync acceptance (confirmed): 24 hours.
- Duplicate event window (confirmed): reject same event type within 2 minutes.
- Invalid sequence handling (confirmed): reject immediately (e.g., check-out before check-in in same shift).
- Grace period (default) is 15 minutes (tenant can change policy values).
- Auto check-out timeout target is 60 minutes outside verification conditions (tenant-configurable).
- Auto check-out timestamp rule (confirmed): checkout time is the last verified presence timestamp.
- Overtime is auto-calculated with exact-minute precision.

## 7) Anti-Fraud Controls

- Allowed Wi-Fi policy target: list of allowed BSSID per branch.
- Location/geofence policy target: per-branch dynamic radius.
- Admin capture UX baseline:
  - Wi-Fi node creation should support an assisted mobile flow where the admin, while connected to the target company Wi-Fi, taps a button to capture the current network and auto-fill the BSSID
  - manual Wi-Fi entry remains available as fallback
  - branch location creation should support a button to capture the current device location and prefill the branch coordinates
  - manual coordinate entry remains available as fallback
- Device binding required.
- Device uniqueness rule (confirmed):
  - inside the same tenant, one `deviceId` cannot be bound to more than one active employee
  - any re-use requires unbind or approved device-change workflow first
  - all bind, unbind, reject, and override actions must be audit-logged
- Verification policy by platform (confirmed):
  - Mobile: Device + BSSID + Location.
  - Web: Device + Location + Firebase App Check.
- Web-browser technical constraint: BSSID is not reliably available on web clients.
- Practical admin implication:
  - assisted BSSID capture is a mobile-admin flow first
  - on web, the product should fall back to manual BSSID entry or ask the admin to use a mobile device for assisted capture

## 8) Approved Baselines

- Roles matrix baseline is approved in `roles-security-audit-proposals.md`.
- Security baseline is approved in `roles-security-audit-proposals.md`.
- Audit baseline is approved in `roles-security-audit-proposals.md`.

## 9) Tech Stack (Confirmed, high-level)

- Frontend: Expo + React Native Web
- Backend:
  - Firebase Auth + Firestore for the current Spark-first/free MVP foundation
  - Cloud Functions remain the trusted production backend path, but production deployment is deferred behind the cost gate
- Hosting: Vercel (web)
- Design workflow reference: in-repo internal interface system (`docs/design/internal-neo-brutalist-ops.md`)

## 10) Cost And Billing Guardrail

- Phase-1 is `Spark-first` and free-first until explicit approval changes this.
- Do not upgrade Firebase to Blaze without explicit approval.
- Do not deploy Cloud Functions, Cloud Scheduler-backed jobs, SMS/phone auth, or paid-risk App Check enforcement without explicit approval.
- Current source of truth: `cost-gate-and-free-mvp-mode.md`.
- Important product caveat:
  - the live free deployment can be used as an MVP foundation/demo surface
  - full production-grade attendance integrity requires the trusted backend path to be deployed later

## 11) Notes

This is the implementation-ready PRD baseline for MVP phase-1. Any behavioral change must update this document and supporting planning docs in the same change set.

## 12) Clarifications (Plain Language)

- Firebase App Check:
  - A protection layer that verifies requests are coming from your real app, not random scripts or abused clients.
  - Important note: App Check is not a replacement for location or Wi-Fi checks; it is an extra abuse-protection layer.
- Owner override:
  - Means Company Owner can approve an exceptional request even if the normal approver path is Manager/HR.
  - Used only for edge cases to avoid blocking business operations.
  - Confirmed: enabled in phase-1 and must be fully logged (actor, target request, timestamp, reason, before/after values).
- Pending Verification:
  - Means the offline attendance record is saved locally first, then marked as untrusted until backend verification completes.
  - It becomes Final only after sync + validation against policy (device, geofence, BSSID when applicable, timing rules).
  - If verification fails, record status changes to Rejected with a clear rejection reason.
- First-password setup email:
  - This is not passwordless sign-in.
  - The login method remains `email + password`.
  - The email is only the first-login setup step so the employee can define the password before normal sign-in.
- Employee auth email:
  - MVP uses one employee login email (`authEmail`) as the single email for account identity, first-password setup, and future normal login.
  - This email may be company-issued or personal depending on company operations.
  - MVP does not allow reusing the same `authEmail` across multiple tenants in the same Firebase Auth project.

## 13) Confirmed Approval Rules

- Device change request approver: Manager or HR.
- Company Owner has override authority for exceptional blocked cases.
- Every approval, rejection, and override must be audit-logged.

## 14) Confirmed Rule Locks (2026-05-02)

- Offline Max Age = 24h.
- Duplicate Window = 2 min.
- Invalid Sequence = Reject immediately.
- Overtime = Exact minutes.
- Signal Loss = 60 min timer + checkout at last verified presence.

## 15) Supporting Planning Documents

- `project-roadmap.md`: phase-by-phase roadmap from PRD closure to go-live.
- `rules-state-workshop.md`: discussion-first state model and rule options before final lock.
- `roles-security-audit-proposals.md`: approved RBAC/security/audit baseline for MVP.
- `prompt-packs.md`: reusable prompts for PRD/design/build/QA collaboration.
- `agent-execution-constraints.md`: anti-hallucination and secure coding constraints for all agents.
- `cost-gate-and-free-mvp-mode.md`: free/Spark MVP and no-paid-resource guardrail.
- `integration-playbook.md`: controlled integration flow for Firebase, Vercel, GitHub, and internal UI handoff.
- `agent-supervisor-workflow.md`: control-room workflow for review versus execution tasks.
- `external-connection-verification-gate.md`: required verification pass before any external mutations.
- `docs/architecture/attendance-saas-architecture-kickoff.md`: active architecture phase starting point.
- `docs/templates/universal-project-template.md`: reusable master template for future projects.
