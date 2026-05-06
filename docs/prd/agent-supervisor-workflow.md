# Agent Supervisor Workflow (Control Room Model)

- Date: 2026-05-06
- Status: Active operating rule — no code has been written yet

## 1) Purpose

- Define how to use this chat versus future execution chats or agent tasks.
- Keep one place where decisions are reviewed before risky implementation spreads.

## 2) Recommended Working Model

- Use this chat as the control room and review authority.
- Keep product, architecture, security, and integration decisions here.
- Use separate execution tasks or threads only for bounded implementation slices later.

## 3) When To Stay In This Chat

- When closing requirements
- When reviewing architecture
- When approving schema or security changes
- When a task can affect Firebase, Vercel, GitHub, or production environments
- When a task has hidden risk or can create expensive cleanup

## 4) When A Separate Execution Thread Is Good

- A feature slice is already well-defined
- The source-of-truth docs are clear
- The task is local and bounded
- The expected output is code, tests, or a focused patch

## 5) Required Rule For Separate Execution

- Any execution task must receive:
  - source-of-truth docs
  - constraints docs
  - exact scope
  - done criteria
- The execution task must report back:
  - changed files
  - validations run
  - blockers or open decisions

## 6) Non-Negotiable Review Cases

- Firebase project creation or mutation
- Firestore rules changes
- Vercel environment changes
- GitHub Actions and secret changes
- Authentication and role logic changes
- Data model changes

## 7) Recommended Future Pattern

- This chat:
  - planning
  - approvals
  - review
  - risky integration checks
- Execution thread or agent:
  - one implementation slice at a time
  - no invented requirements
  - no cloud mutation unless verification gate is passed

## 8) Why This Model Is Better

- It reduces silent drift from the plan.
- It keeps risky actions under one clear review stream.
- It makes it easier to catch hallucinated behavior early.
