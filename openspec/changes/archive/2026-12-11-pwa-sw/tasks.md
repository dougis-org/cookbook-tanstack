# Tasks

Process details (worktree, issue lifecycle, review, PR triage loop, archive) are defined in `skills/openspec-apply-change` and `skills/openspec-archive-change`. Follow them; do not restate them here.

Ownership: Implementer: TBD | Reviewer(s): repo owner | Required approvals: 1

Dependencies (see design): #760 icons, #761 manifest, #762 head wiring must land for installability; #765 serving headers must ship with this change.

## Preparation

- [x] Enter the change's worktree `.worktrees/pwa-sw` (create from `origin/main` if missing) and confirm the branch is pushed to remote
- [x] Confirm the offline icon path from #760 (fallback: `public/logo192.png`)

## Preflight

- [x] Verify `pr-review-toolkit:review-pr` is available; if not, halt, tell the user the plugin is required with install guidance, and wait for confirmation

## Execution

Write the failing test first for each task.

- [x] Mark issue #764 in-progress (apply skill, "Issue lifecycle")
- [x] 1. `public/sw.js` skeleton: version constant, `shouldHandle` predicate, `module.exports` guard — verify: `npx vitest run src/lib/pwa` predicate cases pass; tests: T1-T4
- [x] 2. `install` handler: `skipWaiting`, precache offline page and icon (icon failure tolerated) — verify: vitest install cases; tests: T5, T6
- [x] 3. `activate` handler: delete stale `cookbook-*` caches, `clients.claim()` — verify: vitest activate case; tests: T7
- [x] 4. `fetch` handler: navigation-only network-first, offline fallback, no `cache.put` — verify: vitest fetch cases; tests: T8-T11
- [x] 5. `public/offline.html` (inline CSS, stored-theme script, Try Again) — verify: vitest static-content checks, manual view; tests: T12-T14
- [x] 6. `src/lib/pwa/register-sw.ts` with prod / `VITE_ENABLE_SW` gating, error swallowing — verify: vitest with mocked `navigator.serviceWorker`; tests: T15-T19
- [x] 7. Call registration from client-only effect in `src/routes/__root.tsx` — verify: vitest/RTL render does not throw, no register call in test env; tests: T20
- [x] 8. Playwright spec on production server with `serviceWorkers: 'allow'` (register, offline navigation, caches contents, Try Again, non-GET untouched) — verify: `npm run build` then the spec passes; tests: T21-T24
- [x] 9. `docs/pwa.md` sections "Service worker" and "Kill switch" (create file if absent; append only), including phase 2 update-prompt plan and #765 header requirement — verify: doc review, markdown lint; tests: T25

Reuse existing project code before writing new logic.

## Pre-Commit Code Review

- [x] Before every commit, run the `openspec-review-code` sub-agent and silently apply all clearly-correct findings, then re-run tests (first review covers the branch; later ones only changes since the last reviewed commit)

## Validation

- [x] Run the repo's local equivalents of its CI checks: tests (`npm run test`, `npm run test:e2e` incl. the SW spec), build, lint/static analysis/type checks, security checks, and coverage requirements, per README / CLAUDE.md / AGENTS.md and CI config. All must pass before any push.
- [x] Manual: offline behavior verified via Playwright (Chromium offline mode); Lighthouse installability and Android check deferred to #767 (needs #760-#762)
- [x] All tasks above marked complete

## PR and Merge

- [x] Commit, push, open PR to `main`; body includes `Closes #764`
- [x] Mark issue in-review
- [x] Run the apply skill's PR triage loop (review-pr sub-agent plus `gh pr checks --required --watch --fail-fast`; at most two fix iterations, then escalate)
- [x] Enable auto-merge (`gh pr merge <PR-URL> --auto --merge`, never `--admin`) only after the triage loop is clean, then watch until `MERGED`
- [x] Apply is complete only when the PR is merged with every required CI check and quality gate passing. Fix failures in code; never waive, lower, skip, or disable a check.

Blocking: CI failure, security finding, or unresolved review comment → fix → validate locally → push → re-check.

## Post-Merge

- [x] Run `/opsx:archive` (spec sync, single-commit archive via doc-branch PR with auto-merge, worktree removal, branch prune)
