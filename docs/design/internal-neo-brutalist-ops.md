# Professional Attendance Ops UI

Date: 2026-05-06
Status: Active design spec — not implemented

## Purpose

This project uses an in-repo interface system for all Attendance SaaS screens. The UI must be implemented from app logic, shared primitives, and local design tokens only. Do not copy generated HTML/CSS exports into production components. Page readiness is tracked in `docs/design/page-design-status.md`.

## Design Direction

- Professional operational SaaS: clear separation between pages, calm surfaces, restrained borders, strong hierarchy, and confident action color.
- Light-first working surfaces with dark command headers only where contrast improves orientation.
- Product logic stays separate from presentation. UI wrappers can change, but auth, tenant resolution, attendance capture, request review, and reporting behavior must not be weakened.
- Arabic and English text must remain readable with clear spacing and no cramped mixed-direction layouts.
- Unfinished pages should render a clear `قيد التصميم` surface instead of broken navigation or mixed partial screens.

## Core Tokens

- Canvas: warm paper with a subtle professional wash, never flat default white.
- Surface: white and soft raised panels with restrained borders.
- Ink: high-contrast black for labels and headings.
- Primary accent: teal for commit actions.
- Secondary accent: operational blue for navigation and focus.
- Amber accent: attention and pending state markers.
- Danger: red only for destructive or failed states.

## Motion Rules

- Page sections should avoid heavy decoration and layout motion.
- Press states should feel responsive with a slight translation and shadow change.
- Avoid heavy layout animation around forms that can interrupt typing.
- Keep motion decorative and state-supporting, never required to understand the page.

## Shared Components

Use the primitives in `apps/client/src/components/ui/ops-primitives.tsx`:

- `OpsScreen` for page background, safe scroll, and responsive width.
- `OpsHero` for page title, context, actions, and status chips.
- `OpsCard` and `OpsPanel` for raised operational surfaces.
- `OpsButton`, `OpsInput`, `OpsStatusBadge`, `OpsNotice`, and `OpsEmptyState` for common interactions.

## Page Map

- `/login`: real authentication entry. It should open first from `/`.
- `/operations`: command dashboard and route map.
- `/employee-home`: employee attendance and self-service request lane.
- `/admin-setup`: branch, Wi-Fi, policy, holiday, employee, and shift setup lane.
- `/requests-center`: manager/HR request review lane.
- `/reports-center`: attendance-session reporting lane.
- `/settings`: runtime, account, and environment checks.
- `/audit-log`: compliance and audit event surface.
- `/super-admin`: placeholder until platform scope is implemented.
- `/design-preview`: local interface lab for tokens, components, and states.

## Implementation Guardrails

- Preserve Firebase and Firestore contracts.
- Do not add fake business rules to satisfy visual layout.
- If data is unavailable in Spark/free mode, show a scoped notice or placeholder.
- Keep route files thin and screen logic inside feature folders.
- Prefer extending shared primitives before creating one-off visual patterns.
