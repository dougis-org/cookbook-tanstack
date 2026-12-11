# Tasks

Process details (worktree, issue lifecycle, review, PR triage loop, archive) are defined in `skills/openspec-apply-change` and `skills/openspec-archive-change`. Follow them; do not restate them here.

Ownership: Implementer: TBD | Reviewer(s): TBD | Required approvals: 1

## Preparation

- [x] Enter the change's worktree `.worktrees/pwa-manifest` (create from `origin/main` if missing) and confirm branch `pwa-manifest` is pushed to remote
- [x] Confirm sibling #760 (icons) has merged into `main` and rebase onto it; if not, halt and tell the user (icons are required on disk)

## Preflight

- [x] Verify `pr-review-toolkit:review-pr` is available; if not, halt, tell the user the plugin is required with install guidance, and wait for confirmation

## Execution

Write the failing test first for each item.

- [x] Mark issue #761 in-progress (apply skill, "Issue lifecycle")
- [x] 1. Write failing Vitest `src/lib/__tests__/pwa-manifest.test.ts` — verify: `npx vitest run src/lib/__tests__/pwa-manifest.test.ts` fails for the right reason; tests: T1-T7
- [x] 2. Create `public/manifest.webmanifest` with the content from issue #761 — verify: Vitest file passes; tests: T1-T7
- [x] 3. Delete `public/manifest.json` and update any references (search with Grep for `manifest.json`) — verify: file absent, no references; tests: T2
- [x] 4. Create `docs/pwa.md` manifest section (colors mirror `--theme-bg`; short_name note; start_url decision) — verify: file exists and states the mirror; tests: T5
- [x] 5. Verify `/?source=pwa` renders like `/` (route, canonical, caching); if not, change `start_url` to `/` and update spec — verify: manual run plus Playwright case; tests: T9
- [x] 6. Write Playwright `src/e2e/pwa-manifest.spec.ts` (200, JSON, name parity, icons 200; content-type case enabled if #765 merged, else `test.fixme` referencing #765) — verify: `npx playwright test src/e2e/pwa-manifest.spec.ts`; tests: T8-T11

Reuse existing project code before writing new logic.

## Pre-Commit Code Review

- [x] Before every commit, run the `openspec-review-code` sub-agent and silently apply all clearly-correct findings, then re-run tests (first review covers the branch; later ones only changes since the last reviewed commit)

## Validation

- [x] Run the repo's local equivalents of its CI checks: tests, build, lint/static analysis/type checks, security checks, and coverage requirements, using commands from README / CLAUDE.md / AGENTS.md and CI config. All must pass before any push.
- [x] Manual: Chrome DevTools Application > Manifest shows no errors (installability "OK" only after #762/#764); note Android `short_name` truncation result in `docs/pwa.md`
- [x] All tasks above marked complete

## PR and Merge

- [x] Commit, push, open PR to `main`; body includes `Closes #761`
- [x] Mark issue in-review
- [x] Run the apply skill's PR triage loop (review-pr sub-agent plus `gh pr checks --required --watch --fail-fast`; at most two fix iterations, then escalate)
- [x] Enable auto-merge (`gh pr merge <PR-URL> --auto --merge`, never `--admin`) only after the triage loop is clean, then watch until `MERGED`
- [x] Apply is complete only when the PR is merged with every required CI check and quality gate passing. Fix failures in code; never waive, lower, skip, or disable a check.

Blocking: CI failure, security finding, or unresolved review comment → fix → validate locally → push → re-check.

## Post-Merge

- [x] Run `/opsx:archive` (spec sync, single-commit archive via doc-branch PR with auto-merge, worktree removal, branch prune)
