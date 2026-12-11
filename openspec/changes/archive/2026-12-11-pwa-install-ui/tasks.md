# Tasks

Process details (worktree, issue lifecycle, review, PR triage loop, archive) are defined in `skills/openspec-apply-change` and `skills/openspec-archive-change`. Follow them; do not restate them here.

Ownership: Implementer: TBD (apply agent) | Reviewer(s): repo owner | Required approvals: 1

## Preparation

- [x] Enter the change's worktree `.worktrees/pwa-install-ui` and confirm the branch `pwa-install-ui` is pushed to remote

## Preflight

- [x] Verify `pr-review-toolkit:review-pr` is available; if not, halt, tell the user the plugin is required with install guidance, and wait for confirmation
- [x] Check status of sibling PWA changes (`pwa-manifest`, `pwa-sw`, `pwa-head`); note in the PR whether they have merged (not a blocker)

## Execution

Write the failing test first for each item.

- [x] Mark issue #766 in-progress (apply skill, "Issue lifecycle")
- [x] 1. `src/lib/pwa/useInstallPrompt.ts`: iOS detection helper + hook (events, standalone, `promptInstall`, cleanup) — verify: `npx vitest run src/lib/pwa`; tests: T1-T9
- [x] 2. SSR/mount gating in the hook — verify: server-render test shows nothing, no hydration warning; tests: T10
- [x] 3. `src/components/pwa/InstallAppButton.tsx`: Chromium path, state-based rendering, `install-*` classes, tokens, focus ring — verify: `npx vitest run src/components/pwa`; tests: T11-T16, T21
- [x] 4. iOS instructions dialog with focus management — verify: component tests; tests: T17-T19
- [x] 5. Insert `<InstallAppButton />` in `src/components/Header.tsx` drawer below the theme picker — verify: Header test; tests: T20
- [x] 6. Playwright Chromium spec (synthetic `beforeinstallprompt`, standalone emulation) — verify: `npm run test:e2e` for the new spec; tests: T22, T23
- [x] 7. Manual visual check across four themes; update `design-system/components/` if a new dialog pattern was introduced — verify: checklist in PR; tests: T24

Reuse existing project code (e.g. `ConfirmDialog` pattern) before writing new logic.

## Pre-Commit Code Review

- [x] Before every commit, run the `openspec-review-code` sub-agent and silently apply all clearly-correct findings, then re-run tests (first review covers the branch; later ones only changes since the last reviewed commit)

## Validation

- [x] Run the repo's local equivalents of its CI checks: tests, build, lint/static analysis/type checks, security checks, and coverage requirements, using commands from CLAUDE.md / AGENTS.md and CI config. All must pass before any push.
- [x] `openspec validate pwa-install-ui --strict` passes
- [x] All tasks above marked complete

## PR and Merge

- [x] Commit, push, open PR to `main`; body includes `Closes #766`
- [x] Mark issue in-review
- [x] Run the apply skill's PR triage loop (review-pr sub-agent plus `gh pr checks --required --watch --fail-fast`; at most two fix iterations, then escalate)
- [x] Enable auto-merge (`gh pr merge <PR-URL> --auto --merge`, never `--admin`) only after the triage loop is clean, then watch until `MERGED`
- [x] Apply is complete only when the PR is merged with every required CI check and quality gate passing. Fix failures in code; never waive, lower, skip, or disable a check.

Blocking: CI failure, security finding, or unresolved review comment → fix → validate locally → push → re-check.

## Post-Merge

- [x] Run `/opsx:archive` (spec sync, single-commit archive via doc-branch PR with auto-merge, worktree removal, branch prune)
