# Universal Project Template (Master v1.0)

- Purpose: reusable planning and execution template for any software project
- Usage: duplicate this file for a new project, then fill it section by section
- Rule: if a new phase appears during real work, add it back to this master template

## 0) How To Use
- Start from top to bottom.
- Do not skip unresolved sections; mark them as `OPEN_DECISION`.
- Separate business decisions from technical decisions.
- Each phase must end with explicit outputs and approval gate.
- Keep one source of truth per topic to avoid conflicting docs.
- Never assume a fixed vendor, language, hosting provider, database, or design tool.
- At the start of every new project, ask stack questions in a vendor-neutral way first, then lock decisions explicitly.
- Never finalize a major technical choice without explicit user approval.
- Do not invent behavior, scope, stack choices, workflows, data fields, or priorities from assumption.
- If the choice is not explicitly approved or documented, stop that branch of implementation and record `OPEN_DECISION`.

## 0.2) Explicit Approval Gate For Major Technical Choices
- Must be approved explicitly before implementation:
  - frontend framework
  - backend framework or provider
  - database choice
  - hosting/deployment choice
  - auth provider
  - state management approach
  - styling/design-system approach
  - offline strategy if it materially affects architecture
- If still undecided:
  - mark as `OPEN_DECISION`
  - provide options with tradeoffs
  - do not silently implement one path

## 0.3) No From-My-Head Rule
- The agent must not:
  - silently choose a provider because it is familiar
  - silently choose a library because it is common
  - silently add fields or workflows because they feel standard
  - silently expand scope because it seems useful
- The agent may:
  - recommend options
  - explain tradeoffs
  - propose a preferred path
- But it must not:
  - treat a proposal as approved implementation
  - let examples become decisions
  - convert assumptions into code without approval or existing source-of-truth docs

## 0.4) Cost And Paid-Resource Gate
- Before using any external service, clarify whether the project is:
  - free-first
  - budget-capped
  - paid-production
  - enterprise/managed by another team
- The agent must not:
  - upgrade billing plans
  - attach payment methods
  - enable paid APIs
  - deploy billing-gated infrastructure
  - enable paid-risk enforcement features
  - configure background jobs that require paid infrastructure
- If a required feature needs paid infrastructure:
  - stop that branch
  - mark `COST_GATE_REQUIRED`
  - explain the exact cost-related dependency
  - propose the safest free/demo alternative if one exists

## 0.1) Vendor-Neutral Kickoff Rule
- Ask these before suggesting implementation details:
  - Preferred frontend stack:
  - Preferred backend stack:
  - Preferred language(s):
  - Preferred database:
  - Preferred hosting/deployment target:
  - Preferred infra style:
    - managed platform
    - VPS
    - Docker
    - Kubernetes
    - serverless
  - Preferred auth provider:
  - Preferred CI/CD platform:
  - Preferred design source:
    - Figma
    - internal design
    - none yet
- Example answer space:
  - Frontend:
    - React
    - Next.js
    - React Native
    - Flutter
    - Vue
    - plain web
  - Backend:
    - Firebase
    - Supabase
    - Node/Nest
    - Laravel
    - Django
    - Go
    - Rails
  - Hosting:
    - Vercel
    - Railway
    - Render
    - Fly.io
    - AWS
    - GCP
    - Azure
  - Database:
    - Firestore
    - Postgres
    - MySQL
    - Supabase Postgres
    - MongoDB
- Rule:
  - examples are only prompts, not defaults
  - the template must record the user's actual choices explicitly

## 1) Project Snapshot

### Fill These Fields
- Project name:
- One-line summary:
- Business goal:
- Problem being solved:
- Project owner:
- Stakeholders:
- Target users:
- Target platforms:
- Deadline or target milestone:
- Budget or budget constraint:
- Compliance or legal sensitivity:

### Questions To Ask
- Why does this project need to exist now?
- What happens if we do nothing?
- Who loses or gains the most from this project?
- Is this internal tooling, client delivery, SaaS, marketplace, or consumer product?
- Is there an existing system we are replacing or integrating with?

### Outputs
- Project summary approved
- Stakeholder list approved
- Business context documented

## 2) Discovery And PRD

### 2.1 Product Vision
- What is the ideal end-state?
- What should users be able to do that they cannot do today?
- What must be true for leadership to call this successful?

### 2.2 Problem Statement
- What exact pain points exist today?
- What is broken operationally, technically, financially, or experientially?
- What evidence proves the problem is real?

### 2.3 User Types And Roles
- List all user categories.
- Define goals, frustrations, permissions, and risk level for each role.
- Clarify internal vs external users.

### 2.4 Success Metrics
- Define measurable KPIs.
- Include reliability, speed, adoption, accuracy, cost, and security where relevant.
- Avoid vague goals like "works well"; convert to measurable targets.

### 2.5 Scope
- In scope for MVP:
- Out of scope for MVP:
- Deferred to phase 2:

### 2.6 Constraints
- Tech stack constraints:
- Platform constraints:
- Budget constraints:
- Team constraints:
- Compliance constraints:
- Timeline constraints:

### PRD Questions
- What is the smallest version that still solves the real problem?
- What is intentionally excluded to protect delivery speed?
- What assumptions are we making without proof?
- Which assumptions are dangerous if wrong?

### Outputs
- PRD approved
- Scope freeze for current milestone
- KPI baseline approved

## 3) Features And Modules

### Core Modules
- List each module by name.
- Describe its purpose in one sentence.
- Define owner role or team.

### Feature Inventory
- Feature name:
- User benefit:
- Trigger:
- Inputs:
- Outputs:
- Dependencies:
- Acceptance criteria:

### Questions
- Which feature is core vs support vs future?
- Which feature creates complexity without strong value?
- Which features require shared infrastructure?

### Outputs
- Feature map approved
- Module boundaries approved

## 4) Roles, Permissions, And Communication

### Roles Matrix
- Role name:
- What this role can read:
- What this role can create:
- What this role can edit:
- What this role can approve:
- What this role can override:
- What this role must never access:

### Communication Paths
- Who submits requests to whom?
- Who approves or rejects?
- Who receives notifications?
- Which actions must generate audit logs?
- Which actions require visibility to higher authority?

### Questions
- Where could abuse happen if permissions are too broad?
- Where could operations get blocked if permissions are too narrow?
- Which exceptional actions need a trusted override path?

### Outputs
- Roles matrix approved
- Approval chains approved
- Communication flow approved

## 5) Workflows, Requests, And State Diagrams

### Primary User Journeys
- Journey name:
- Actor:
- Start condition:
- Steps:
- Success outcome:
- Failure outcome:

### Identity And Onboarding Journeys
- Account creation path:
- Invitation or activation path:
- First login path:
- Password or credential setup path:
- Login identifier policy:
  - one email only
  - separate login and contact emails
  - phone-first
  - other
- Reuse policy for login identifiers across organizations/projects:
  - forbidden
  - allowed with shared identity
  - undecided
- Device or environment binding path if applicable:
- Failure and recovery path:
- If binding exists, also define:
  - what the first successful bind does
  - what happens on same-device re-login
  - what happens on different-device login
  - whether a reserved or pending-reset state exists
  - who can approve ownership transfer
  - what audit trail is required
  - what exact identifier source is used on each platform
  - whether any platform only supports install-scoped identity instead of hardware identity

### Request Workflows
- Request type:
- Who can submit:
- Who can approve:
- Required fields:
- Required evidence or attachments:
- SLA or response expectation:
- If the request changes an authoritative record:
  - what exact fields may be proposed by the requester?
  - what fields must remain server-recomputed instead of manually editable?
  - does approval create a replacement snapshot, a compensating event, or both?
  - how is the original record preserved for audit?

### State Diagram Template
- Entity name:
- States:
- Valid transitions:
- Invalid transitions:
- Terminal states:
- Recovery path:

### Questions
- What happens if the user stops halfway?
- What happens if two actors act at the same time?
- What happens if an approval is delayed?
- Which state transitions must be blocked automatically?

### Outputs
- User journeys approved
- Request workflows approved
- State models approved

## 6) Business Rules And Edge Cases

### Rules Catalog
- Rule ID:
- Rule description:
- Why it exists:
- Applies to:
- Configurable or fixed:
- Validation method:
- Failure behavior:

### Edge Cases
- Duplicate submissions
- Invalid sequence
- Offline actions
- Retried requests
- Partial failure
- Missing permissions
- Mismatched environment or configuration
- Timezone issues
- Localization issues

### Questions
- Which rules must be globally fixed vs tenant-configurable?
- Which rules require exact calculation vs rounded logic?
- Which rules are high-risk for fraud or revenue leakage?

### Outputs
- Business rules approved
- Edge-case handling approved

## 7) Data Model And Schema Planning

### High-Level Entities
- Entity name:
- What it represents:
- Main identifiers:
- Key relationships:
- Lifecycle:

### Detailed Schema Planning
- Required fields:
- Optional fields:
- Derived fields:
- Immutable fields:
- Audit-sensitive fields:

### Uniqueness And Ownership Constraints
- Which fields must be unique globally?
- Which fields must be unique per tenant/org/project?
- Which resources can be owned by only one active actor at a time?
- What workflow is required before ownership can move?
- What happens on conflict?
- If device/environment binding exists:
  - how is first binding created?
  - how is a pending replacement represented?
  - what server-side check prevents duplicate active ownership?
  - what request workflow is required before rebinding?

### Entity Field Groups Workshop
- For each important entity, split fields into:
  - core required fields
  - required-at-creation fields
  - optional convenience fields
  - sensitive fields
  - system-managed fields
  - manager-operational fields if role splitting exists
- Rule:
  - do not implement write flows until these field groups are explicitly approved
  - examples listed during discussion must not become schema by accident

### Data Questions
- What is the source of truth for each entity?
- Which fields are user-entered vs system-generated?
- Which values must never be hardcoded?
- Which fields require indexing?
- Which fields contain sensitive or regulated data?

### Outputs
- Entity map approved
- High-level schema approved
- Detailed schema plan ready for architecture phase

## 8) Integrations And External Services

### Integration Inventory
- Service name:
- Why it is needed:
- Environment setup:
- Authentication method:
- Failure fallback:
- Cost consideration:
- Locked vendor or still open decision:

### Delivery And Source Control Integrations
- Git provider:
- Branch strategy:
- Pull request review policy:
- CI platform:
- Deployment triggers:
- Secret ownership model:

### Questions
- Is this integration required for MVP or future phase?
- What breaks if this service is down?
- What must be mocked locally?
- What secrets or credentials are needed?

### Outputs
- Integration list approved
- Environment dependency list approved
- Secret and credential dependency list approved
- Source control and CI contract approved
- External connection verification gate defined

## 9) UX, UI, And Design System

### UX Scope
- Screen inventory:
- Navigation model:
- Desktop behavior:
- Mobile behavior:
- Tablet behavior:
- Thin operational or pilot console needed before polished product UX:

### Design Direction
- Brand tone:
- Visual style:
- Typography direction:
- Motion principles:
- Accessibility baseline:
- Design token strategy:

### Theme Requirements
- Light mode required:
- Dark mode required:
- Tenant branding support required:
- Localization and RTL required:

### UI Questions
- What must be visible at a glance on each key screen?
- Which user actions are high-frequency and must be fastest?
- Which screens require empty states, loading states, and error states?
- What information density is appropriate for the target user?
- Is there value in building a thin operational console first so the team can validate real flows before wider UI breadth?
- Which admin setup actions should support assisted capture from the current environment?
  - capture current location
  - capture current network or device context
  - scan or autofill identifiers
  - manual fallback only

### Outputs
- Screen map approved
- Theme and design system requirements approved
- Dark mode and accessibility requirements approved

## 10) Technical Architecture

### Stack Decisions
- Frontend framework:
- Backend framework or services:
- Database:
- Auth provider:
- Hosting:
- Background jobs:
- File storage:
- Notification stack:

### Stack Discovery Questions
- Is the stack already mandated, partially constrained, or fully open?
- Are we choosing managed services or self-hosted components?
- Is Docker required from day one?
- Will this run as serverless, containerized services, or both?
- Are we optimizing first for speed of delivery, cost, portability, or control?
- Do we need one codebase for web/mobile, or separate apps?
- Are there forbidden vendors, languages, or cloud providers?

### App Structure
- Repo structure:
- Module boundaries:
- Shared libraries:
- Config management:
- Environment strategy:

### Runtime And Environment Contract
- Environments:
- Public runtime config:
- Server-only secrets:
- Local development strategy:
- CI validation rules:
- Cost/billing posture:
- Paid-resource approval process:
- Budget alerts or usage monitoring:

### Identity And Context Foundation
- Auth bootstrap plan:
- Session bootstrap path:
- Organization or tenant context resolution:
- Role guard location:
- Current-user hydration strategy:
- Missing-membership fallback:
- Self-service bootstrap path for actor-specific runtime context if needed:
  - attendance capture context
  - checkout context
  - scoped approval work queue
  - other

### Async And Background Pipelines
- Pipeline name:
- Trigger:
- Trusted executor:
- Idempotency strategy:
- Failure handling:
- Audit requirement:
- Per-platform storage/runtime differences:
  - Does this pipeline need a local queue?
  - If yes, is the storage adapter identical on web and native, or does one platform require a fallback?
  - Are there bundler, browser, or hosting headers required for the chosen local-storage technology?
  - Are there platform permissions or entitlements required before runtime signals become available?

### Architecture Questions
- Monolith, modular monolith, or multi-service?
- What belongs in client vs server?
- What is the sync strategy for offline or delayed actions?
- Which operations must be idempotent?
- Where should validation happen: client, server, security rules, or all?
- How is authenticated identity converted into project-specific role or tenant context?
- What happens if auth succeeds but membership lookup fails?

### Outputs
- Architecture baseline approved
- Module and package structure approved
- Environment contract approved
- Background pipeline design approved

## 11) Contracts, Types, And Validation

### Contract Inventory
- Shared enums:
- Stored document contracts:
- API input contracts:
- API output contracts:
- Environment contracts:

### Validation Rules
- Runtime validation library:
- Authoritative enum source:
- Field naming rules:
- Backward compatibility expectations:

### Questions
- Which contracts are shared across client and server?
- Which fields are writable by client vs writable by server only?
- Which enums must be frozen early to avoid churn?

### Outputs
- Contract blueprint approved
- Validation strategy approved

## 12) Security, Privacy, And Audit

### Security Baseline
- Authentication method:
- Authorization model:
- Tenant isolation method:
- Secret handling method:
- Abuse prevention controls:
- Replay protection:

### Privacy And Compliance
- Sensitive data types:
- Data retention:
- Deletion policy:
- Audit requirements:
- Regional or legal constraints:

### Security Questions
- What is the most likely abuse path?
- What is the highest-impact failure?
- Which actions require immutable audit trails?
- Which logs are safe to store?

### Outputs
- Security baseline approved
- Audit model approved
- Privacy controls approved

## 13) Agent Constraints And Automation

### Guardrails
- No invented requirements outside approved docs
- No `any` in app code
- No hardcoded secrets or tenant IDs
- Server-side tenant verification required
- Server time is authoritative when needed
- No paid-resource activation without explicit approval

### Automation Questions
- Which tasks can be delegated to agents safely?
- Which tasks need human sign-off?
- Which docs must be read before any code change?

### Outputs
- Agent constraints approved
- Prompt workflow approved

## 14) Delivery Roadmap

### Milestones
- Milestone name:
- Goal:
- Included features:
- Dependencies:
- Definition of done:

### Risk Register
- Risk:
- Probability:
- Impact:
- Mitigation:
- Owner:

### Questions
- What can block delivery completely?
- Which milestone de-risks the project fastest?
- What should be piloted before full rollout?

### Outputs
- Milestone plan approved
- Risk register approved

### Implementation Slices
- Slice name:
- Included scope:
- Blockers:
- Definition of done:
- Validation steps:

## 15) QA, Release, And Operations

### QA Strategy
- Unit tests needed:
- Integration tests needed:
- E2E tests needed:
- Security tests needed:
- Performance tests needed:

### Release Strategy
- Environments:
- Deployment workflow:
- Rollback plan:
- Monitoring:
- Incident response:

### Questions
- What must be true before launch?
- Which failures are acceptable in pilot but not production?
- Who owns production support?

### Outputs
- QA plan approved
- Release checklist approved
- Operational ownership approved

## 16) Prompt Packs And Execution Notes

### Recommended Prompt Categories
- PRD closure prompts
- Architecture prompts
- Schema prompts
- UI/design prompts
- Feature implementation prompts
- QA prompts
- Security review prompts

### Prompt Rule
- Keep each prompt narrow.
- Attach source-of-truth files.
- Require acceptance criteria in outputs.

## 17) Open Decisions Log

### Format
- Decision ID:
- Topic:
- Why unresolved:
- Options:
- Recommended option:
- Decider:
- Deadline:

## 18) Final Project Readiness Checklist
- [ ] Project snapshot complete
- [ ] PRD approved
- [ ] Scope defined
- [ ] Roles matrix approved
- [ ] Workflow states approved
- [ ] Identity/device binding path approved if applicable
- [ ] Business rules approved
- [ ] Schema plan approved
- [ ] Integration list approved
- [ ] Theme and UI requirements approved
- [ ] Architecture baseline approved
- [ ] Contract blueprint approved
- [ ] Security and audit baseline approved
- [ ] Agent constraints approved
- [ ] Roadmap approved
- [ ] QA and release plan approved

## 19) Template Maintenance Rule
- If a real project reveals a missing stage, missing question, or repeated pain point, update this master template immediately.
- Never allow the template to stay behind reality.
