# App Information Architecture

Date: 2026-05-06
Status: Active design spec — not implemented

This file defines the product page split before any screen is redesigned. The goal is to stop mixing unrelated workflows in one UI and make every role land on pages that match what they are allowed to do.

## Navigation Shells

| Shell                   | Used by            | Layout                                                                       | Purpose                                                                              |
| ----------------------- | ------------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Auth shell              | Signed-out users   | No sidebar. One focused auth surface.                                        | Sign in, company signup by coupon, first-password guidance, password reset feedback. |
| Employee shell          | Employee           | Mobile-first bottom tabs; desktop compact side nav.                          | Daily attendance, own requests, own records, profile/device.                         |
| Tenant operations shell | Owner, Manager, HR | Desktop sidebar + top tenant/context bar; mobile drawer/bottom priority nav. | Company operations, setup, approvals, reports, audit according to role.              |
| Platform shell          | SuperAdmin         | Desktop platform sidebar + tenant search; mobile simplified list/detail.     | Tenants, coupons, platform users, platform audit, manual onboarding.                 |

## Auth Pages

| Route             | Page                    | Audience                      | Primary focus                                           | Notes                                               |
| ----------------- | ----------------------- | ----------------------------- | ------------------------------------------------------- | --------------------------------------------------- |
| `/sign-in`        | Sign in                 | All roles                     | Email/password login and workspace resolution.          | This replaces the current mixed login presentation. |
| `/company-signup` | Company signup          | New company Owner with coupon | Redeem SuperAdmin coupon and create first tenant owner. | Not an employee signup page.                        |
| `/password-setup` | Password setup guidance | Invited employees/admins      | Explain first password setup/reset email state.         | Firebase email handles the actual reset link.       |
| `/login`          | Legacy redirect         | All roles                     | Redirect to `/sign-in`.                                 | Keep only for backward compatibility.               |

## Role-Based Landing Pages

| Role       | First page after sign in | Why                                                                                         |
| ---------- | ------------------------ | ------------------------------------------------------------------------------------------- |
| Employee   | `/employee/today`        | The employee's main job is check-in/check-out, request fixes, and see own attendance state. |
| Manager    | `/manager/overview`      | The manager needs scoped branch/team status, approvals, shifts, and reports.                |
| HR         | `/hr/overview`           | HR needs employee records, requests, holidays, shifts, and company reports.                 |
| Owner      | `/owner/overview`        | Owner needs full company health, setup, policy, reports, audit, and override visibility.    |
| SuperAdmin | `/platform/overview`     | SuperAdmin manages tenants, coupons, platform onboarding, and platform audit.               |

## Employee Shell

| Route                | Page               | Focus                                                                     |
| -------------------- | ------------------ | ------------------------------------------------------------------------- |
| `/employee/today`    | Today              | Current shift, check-in/check-out, verification readiness, offline queue. |
| `/employee/requests` | My requests        | Submit device change or attendance adjustment and track status.           |
| `/employee/records`  | My attendance      | Own attendance history, final/rejected/adjusted states.                   |
| `/employee/profile`  | Profile and device | Account summary, bound device, language/theme, sign out.                  |

## Manager Shell

| Route                 | Page            | Focus                                                            |
| --------------------- | --------------- | ---------------------------------------------------------------- |
| `/manager/overview`   | Team overview   | Scoped attendance snapshot, exceptions, pending approvals.       |
| `/manager/attendance` | Team attendance | Team sessions, rejected/pending verification records.            |
| `/manager/requests`   | Approvals       | Device-change and adjustment requests for scoped employees.      |
| `/manager/shifts`     | Team shifts     | Shift assignment and weekly-off operations for scoped employees. |
| `/manager/branches`   | Scoped branches | View/update assigned branch setup and Wi-Fi nodes where allowed. |
| `/manager/reports`    | Scoped reports  | Branch/team reporting and export-ready views.                    |

## HR Shell

| Route                 | Page                | Focus                                                             |
| --------------------- | ------------------- | ----------------------------------------------------------------- |
| `/hr/overview`        | HR overview         | Employee status, requests, holidays, and attendance exceptions.   |
| `/hr/employees`       | Employees           | Create/update/deactivate employees and send password setup email. |
| `/hr/requests`        | Requests            | Review employee device-change and attendance-adjustment requests. |
| `/hr/shifts-holidays` | Shifts and holidays | Assign shifts, weekly off, and manage holidays.                   |
| `/hr/reports`         | Company reports     | Full HR attendance reporting.                                     |
| `/hr/settings`        | HR settings         | Account, language, theme, sign out.                               |

## Owner Shell

| Route                    | Page                   | Focus                                                                  |
| ------------------------ | ---------------------- | ---------------------------------------------------------------------- |
| `/owner/overview`        | Company overview       | Full tenant health, today's operation, setup gaps, and risk signals.   |
| `/owner/employees-roles` | Employees and roles    | Create HR/Manager/Employee accounts, scopes, and deactivate users.     |
| `/owner/branches-wifi`   | Branches and Wi-Fi     | Branches, geofence, BSSID allowlist, assisted capture paths.           |
| `/owner/policies`        | Policies               | Attendance policy, offline limits, duplicate window, App Check status. |
| `/owner/shifts-holidays` | Shifts and holidays    | Company-wide shifts, weekly off, holidays.                             |
| `/owner/requests`        | Requests and overrides | Approvals plus exceptional owner override with mandatory reason.       |
| `/owner/reports`         | Reports                | Company-wide reports and exports.                                      |
| `/owner/audit`           | Audit log              | Security and operational audit events.                                 |
| `/owner/settings`        | Company settings       | Tenant profile, runtime status, account, language/theme.               |

## Platform Shell

| Route                | Page              | Focus                                                     |
| -------------------- | ----------------- | --------------------------------------------------------- |
| `/platform/overview` | Platform overview | SaaS health, tenants needing setup, platform alerts.      |
| `/platform/tenants`  | Tenants           | Create/disable tenants and inspect tenant setup status.   |
| `/platform/coupons`  | Coupons           | Generate and track company signup coupons.                |
| `/platform/owners`   | Owner onboarding  | Create or resend setup for initial tenant owner accounts. |
| `/platform/audit`    | Platform audit    | Platform-level tenant/user/coupon events.                 |
| `/platform/settings` | Platform settings | SuperAdmin account and environment checks.                |

## Design Rules

- Auth pages never show the application sidebar.
- Employee pages do not show admin setup, tenant-wide reports, or audit navigation.
- Manager pages are scoped to assigned branches/team.
- HR pages focus on employee lifecycle, shifts/holidays, requests, and reports; Wi-Fi edit controls are not primary HR work.
- Owner pages show the full company setup and audit surface.
- SuperAdmin pages are outside tenant operations and should not look like employee/company pages.
- Existing legacy routes such as `/operations`, `/admin-setup`, `/requests-center`, `/reports-center`, `/settings`, `/audit-log`, and `/super-admin` should either redirect to the new role route or stay as temporary `قيد التصميم` placeholders during migration.
