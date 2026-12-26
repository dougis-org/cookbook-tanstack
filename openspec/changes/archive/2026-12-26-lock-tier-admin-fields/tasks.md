# Tasks

Process (worktree, issue lifecycle, pre-commit review, PR triage, archive) is defined in `skills/openspec-apply-change` and `skills/openspec-archive-change`. Follow them; do not restate them here.

Ownership: Implementer: assigned agent | Reviewer(s): separate Devin review session, repo owner | Required approvals: owner approved the fix on 2026-12-26

## Preparation

- [x] Enter the change's worktree `.worktrees/lock-tier-admin-fields` and confirm the branch is pushed to remote

## Preflight

- [x] Confirm a separate Devin review session can be started. The owner approved it in place of `pr-review-toolkit:review-pr` until TOOLS-10 and TOOLS-7 are built.

## Execution

- [x] 1. Set `input: false` on `tier` and `isAdmin` — verify: `src/lib/__tests__/auth-privileged-fields.integration.test.ts` fails before and passes after; tests: T1 to T4

## Pre-Commit Code Review

- [x] Run `openspec-review-code` before every commit and apply the clearly-correct findings (apply skill, step 8)

## Validation

- [x] Run the repo's CI-equivalent checks (tests, build, lint/static analysis, security, coverage) and make them pass before pushing (apply skill, step 7)

## PR and Merge

- [x] Open the PR and link COOK-423
- [x] Drive it to merge with the `pr-reviewer` skill

## Traceability

- Users cannot set their own tier or isAdmin -> Sign-up includes privileged fields; Profile update includes privileged fields; Profile update includes empty privileged values; Profile update has only preferences -> 1

## Post-Merge

- [x] Run `/opsx:archive`
