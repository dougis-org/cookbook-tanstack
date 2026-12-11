# Tasks

Process details (worktree, issue lifecycle, review, PR triage loop, archive) are defined in `skills/openspec-apply-change` and `skills/openspec-archive-change`. Follow them; do not restate them here.

Ownership: Implementer: TBD | Reviewer(s): TBD | Required approvals: 1

Dependencies: sibling issues #760 (icons), #761 (manifest), #763 (dynamic theme-color), #765 (serving headers). This change links their agreed paths and does not require them to be merged to land.

## Preparation

- [ ] Enter the change's worktree `.worktrees/pwa-head` (create from `origin/main` if missing) and confirm the branch is pushed to remote

## Preflight

- [ ] Verify `pr-review-toolkit:review-pr` is available; if not, halt, tell the user the plugin is required with install guidance, and wait for confirmation

## Execution

- [ ] Mark issue #762 in-progress (apply skill, "Issue lifecycle")
- [ ] 1. Extract head builder and add failing head test, then add manifest, apple-touch-icon and icon links in `src/routes/__root.tsx` — verify: `npx vitest run` on the head test; tests: T1, T2
- [ ] 2. Add `theme-color`, `mobile-web-app-capable`, `apple-mobile-web-app-*` meta (status bar `default`) — verify: head test; tests: T3, T4
- [ ] 3. Update viewport to include `viewport-fit=cover` — verify: head test single viewport; tests: T5
- [ ] 4. Add safe-area padding to header, drawer, footer in `src/components/Header.tsx` and `src/components/Footer.tsx` — verify: component tests for classes, manual notched-device pass in 4 themes; tests: T6, T7, T12
- [ ] 5. Audit standalone navigation (back path on every page type) and fix gaps — verify: Playwright check plus audit notes in PR; tests: T8
- [ ] 6. Confirm print and boot behavior unchanged — verify: existing print, `fouc-prevention`, `hydration-marker` specs pass; tests: T9, T10
- [ ] 7. Add Playwright `src/e2e/pwa-head.spec.ts` head assertions — verify: `npm run test:e2e -- pwa-head`; tests: T11
- [ ] 8. Document decisions (status bar, safe-area) in `docs/` where theming/PWA docs live — verify: doc updated and markdown lint clean; tests: none

Reuse existing project code before writing new logic.

## Pre-Commit Code Review

- [ ] Before every commit, run the `openspec-review-code` sub-agent and silently apply all clearly-correct findings, then re-run tests (first review covers the branch; later ones only changes since the last reviewed commit)

## Validation

- [ ] Run the repo's local equivalents of its CI checks: tests, build, lint/static analysis/type checks, security checks, and coverage requirements. Use commands from README / CLAUDE.md / AGENTS.md and CI config. All must pass before any push.
- [ ] Manual: Lighthouse (viewport, apple-touch-icon, theme color), DevTools manifest detection once #760/#761 are merged, real iPhone and Android pass; record results in the PR
- [ ] All tasks above marked complete

## PR and Merge

- [ ] Commit, push, open PR to `main`; body includes `Closes #762`
- [ ] Mark issue in-review
- [ ] Run the apply skill's PR triage loop (review-pr sub-agent plus `gh pr checks --required --watch --fail-fast`; at most two fix iterations, then escalate)
- [ ] Enable auto-merge (`gh pr merge <PR-URL> --auto --merge`, never `--admin`) only after the triage loop is clean, then watch until `MERGED`
- [ ] Apply is complete only when the PR is merged with every required CI check and quality gate passing. Fix failures in code; never waive, lower, skip, or disable a check.

Blocking: CI failure, security finding, or unresolved review comment → fix → validate locally → push → re-check.

## Post-Merge

- [ ] Run `/opsx:archive` (spec sync, single-commit archive via doc-branch PR with auto-merge, worktree removal, branch prune)
