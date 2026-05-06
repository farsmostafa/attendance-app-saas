# Attendance SaaS GitHub Workflow Baseline (v1.0)

- Date: 2026-05-06
- Status: Target workflow — not implemented

## 0) Repository Status
- This project is at the zero-code documentation phase.
- No git repository has been initialized yet.
- This document defines the target GitHub workflow baseline for when implementation begins.
- GitHub enforcement cannot begin until:
  - `git init` happens locally
  - the correct remote repository is verified
  - the external connection verification gate is passed for GitHub

## 1) Role Of GitHub In This Project
- Source control host
- Pull request review system
- CI workflow runner through GitHub Actions
- Central place for issues, change history, and release notes

## 2) Branch Strategy
- Protected default branch: `main`
- Working branches:
  - `feat/<short-name>`
  - `fix/<short-name>`
  - `docs/<short-name>`
  - `chore/<short-name>`

## 3) Pull Request Rules
- No direct pushes to protected branch.
- Every PR should state:
  - what changed
  - why it changed
  - linked docs or PRD references
  - validation performed
- Every behavior change must link to the source-of-truth doc.

## 4) Required CI Checks
- install
- typecheck
- lint
- tests
- env schema validation
- secret scanning

## 5) Recommended Repo Files
- `.github/workflows/ci.yml`
- `.github/pull_request_template.md`
- `.github/ISSUE_TEMPLATE/feature-request.md`
- `.github/ISSUE_TEMPLATE/bug-report.md`
- `CODEOWNERS` later if team size grows

## 6) Secrets And Permissions
- Store deployment secrets in GitHub Secrets only when needed by Actions.
- Keep Firebase/Vercel secrets scoped by environment.
- Never print secret values in workflow logs.

## 7) Agent Guardrails For GitHub Work
- Agent must not create fake secrets or placeholder production values.
- Agent must not merge around failing checks.
- Agent must update docs when implementation changes behavior or schema.

## 8) Definition Of Healthy GitHub Setup
- Protected branch exists
- CI runs on pull requests
- Required checks block merge
- PR template exists
- Secret scanning is enabled
