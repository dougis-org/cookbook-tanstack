# Tasks

Process details (worktree, issue lifecycle, review, PR triage loop, archive) are defined in `skills/openspec-apply-change` and `skills/openspec-archive-change`. Follow them; do not restate them here.

Ownership: Implementer: TBD | Reviewer(s): TBD | Required approvals: 1

Dependency: sibling change `pwa-head` (static SSR `theme-color` meta). Implementation may proceed independently; the helper creates the tag if absent.

## Preparation

- [ ] Enter the change's worktree `.worktrees/pwa-themecolor` (create from `origin/<default-branch>` if missing) and confirm the branch is pushed to remote

## Preflight

- [ ] Verify `pr-review-toolkit:review-pr` is available; if not, halt, tell the user the plugin is required with install guidance, and wait for confirmation

## Execution

Write the failing test first for each item.

- [ ] Mark issue #763 in-progress (apply skill, "Issue lifecycle")
- [ ] 1. Add `src/lib/theme-colors.ts` (`THEME_COLORS`, `getThemeColor`, `applyThemeColor`) — verify: `npx vitest run src/lib/__tests__/theme-colors.test.ts`; tests: T1, T2, T3, T4, T5
- [ ] 2. Drift test against `design-system/tokens/colors-and-type.css` — verify: same file passes, and fails when a map value is altered; tests: T3
- [ ] 3. Extend `themeInitScript` in `src/routes/__root.tsx` (color map JSON + `<` escaping, create-if-missing meta) — verify: unit test on generated script + Playwright; tests: T6, T7, T8, T9
- [ ] 4. Update `src/contexts/ThemeContext.tsx` mount effect and `applyTheme` to call `applyThemeColor`, keeping ref discipline — verify: `npx vitest run src/contexts/__tests__/ThemeContext.test.tsx`; tests: T10, T11
- [ ] 5. Update every `documentElement.className` write in `src/components/Header.tsx` (preview, cancel, Escape, click-outside, unmount) — verify: `npx vitest run src/components/__tests__/Header.test.tsx`; tests: T12
- [ ] 6. Add Playwright `src/e2e/pwa-theme-color.spec.ts` (per-theme load, switch, hydration warnings) — verify: `npx playwright test src/e2e/pwa-theme-color.spec.ts`; tests: T13, T14, T15
- [ ] 7. Update the theme maintenance checklist comment in `src/routes/__root.tsx` and docs to mention the color map — verify: grep shows checklist lists `src/lib/theme-colors.ts`; tests: T3

Reuse existing project code before writing new logic.

## Pre-Commit Code Review

- [ ] Before every commit, run the `openspec-review-code` sub-agent and silently apply all clearly-correct findings, then re-run tests (first review covers the branch; later ones only changes since the last reviewed commit)

## Validation

- [ ] Run the repo's local equivalents of its CI checks: tests, build, lint/static analysis/type checks, security checks, and coverage requirements. Use commands from README / CLAUDE.md / AGENTS.md and CI config. All must pass before any push.
- [ ] All tasks above marked complete

## PR and Merge

- [ ] Commit, push, open PR to `main`; body includes `Closes #763`
- [ ] Mark issue in-review
- [ ] Run the apply skill's PR triage loop (review-pr sub-agent plus `gh pr checks --required --watch --fail-fast`; at most two fix iterations, then escalate)
- [ ] Enable auto-merge (`gh pr merge <PR-URL> --auto --merge`, never `--admin`) only after the triage loop is clean, then watch until `MERGED`
- [ ] Apply is complete only when the PR is merged with every required CI check and quality gate passing. Fix failures in code; never waive, lower, skip, or disable a check.

Blocking: CI failure, security finding, or unresolved review comment → fix → validate locally → push → re-check.

## Post-Merge

- [ ] Run `/opsx:archive` (spec sync, single-commit archive via doc-branch PR with auto-merge, worktree removal, branch prune)
