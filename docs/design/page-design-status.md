# Page Design Status

Date: 2026-05-06

This file is the design handoff tracker for the Attendance SaaS client. A page is either `Not Started` or `قيد التصميم` and intentionally rendered as a separated placeholder until its turn starts. Page structure comes from `docs/design/app-information-architecture.md`.

**Important:** This project is currently at the zero-code documentation phase. No implementation files exist yet. All pages are at "Not Started" status.

| Route                | Page                    | Status      | Implementation file                                            |
| -------------------- | ----------------------- | ----------- | -------------------------------------------------------------- |
| `/sign-in`           | Sign in                 | Not Started | `apps/client/src/features/auth/login-screen.tsx`               |
| `/company-signup`    | Company signup          | Not Started | `apps/client/src/features/auth/auth-info-screen.tsx`           |
| `/password-setup`    | Password setup guidance | Not Started | `apps/client/src/features/auth/auth-info-screen.tsx`           |
| `/login`             | Legacy login redirect   | Not Started | `apps/client/app/login.tsx`                                    |
| `/employee/today`    | Employee today          | Not Started | `apps/client/app/employee/today.tsx`                           |
| `/manager/overview`  | Manager overview        | Not Started | `apps/client/app/manager/overview.tsx`                         |
| `/hr/overview`       | HR overview             | Not Started | `apps/client/app/hr/overview.tsx`                              |
| `/owner/overview`    | Owner overview          | Not Started | `apps/client/app/owner/overview.tsx`                           |
| `/platform/overview` | Platform overview       | Not Started | `apps/client/app/platform/overview.tsx`                        |
| `/operations`        | Operations console      | Not Started | `apps/client/src/features/operations/operations-console.tsx`   |
| `/employee-home`     | Employee home           | Not Started | `apps/client/src/features/employee/employee-home-screen.tsx`   |
| `/admin-setup`       | Admin setup             | Not Started | `apps/client/src/features/admin/admin-setup-screen.tsx`        |
| `/requests-center`   | Requests center         | Not Started | `apps/client/src/features/requests/requests-center-screen.tsx` |
| `/reports-center`    | Reports center          | Not Started | `apps/client/src/features/reports/reports-center-screen.tsx`   |
| `/settings`          | Settings                | Not Started | `apps/client/src/features/settings/settings-screen.tsx`        |
| `/audit-log`         | Audit log               | Not Started | `apps/client/src/features/audit/audit-log-screen.tsx`          |
| `/super-admin`       | Super admin             | Not Started | `apps/client/src/features/placeholder/coming-soon-screen.tsx`  |
| `/design-preview`    | Design preview          | Not Started | `apps/client/app/design-preview.tsx`                           |

## Current Rule

- No pages have been implemented yet.
- All listed implementation files are planned paths only; none exist in the repository.
- Business logic stays inside its original feature files and is not rewritten during visual work.
