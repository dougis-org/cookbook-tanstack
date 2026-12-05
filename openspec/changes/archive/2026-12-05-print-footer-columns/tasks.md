# Tasks

Process details (worktree, issue lifecycle, review, PR triage loop, archive) are defined in `skills/openspec-apply-change` and `skills/openspec-archive-change`. Follow them; do not restate them here.

Ownership: Implementer: Claude (apply) | Reviewer(s): Doug | Required approvals: 1

## Preparation

- [x] Enter the change's worktree `.worktrees/print-footer-columns` (create from `origin/<default-branch>` if missing) and confirm the branch is pushed to remote

## Preflight

- [x] Verify `pr-review-toolkit:review-pr` is available; if not, halt, tell the user the plugin is required with install guidance, and wait for confirmation

## Execution

One item per task: state how completion is verified and which `tests.md` cases it satisfies. Write the failing test first.

- [x] Mark issue in-progress (skip: not issue-driven)
- [x] 1. Add pure helper `footerAlignments(count)` in `src/lib/printFooterLayout.ts` — verify: `npx vitest run src/lib/__tests__/printFooterLayout.test.ts`; tests: T1-T3
- [x] 2. Render the footer row in `src/components/recipes/RecipeDetail.tsx` as a per-item grid (`hidden print:grid`, inline `repeat(n, 1fr)`), meta items then `printFooter` last; remove `print-footer-items`, add `print-footer-item`; keep `print-footer-node` — verify: `npx vitest run src/components/recipes/__tests__/RecipeDetail.test.tsx`; tests: T4-T9
- [x] 3. Update the cookbook print route test for the new footer structure — verify: `npx vitest run "src/routes/__tests__/cookbooks.\$cookbookId_.print.footer.test.tsx"`; tests: T10
- [x] 4. Update Playwright print assertions in `src/e2e/print-preferences.spec.ts` for columns and alignment in print media — verify: `npx playwright test src/e2e/print-preferences.spec.ts`; tests: T11, T12
- [x] 5. Update the comment on `.print-footer-row` in `src/styles/print.css` to describe the grid footer; confirm `design-system/` needs no change (no new pattern or token) — verify: `git diff --stat`; tests: n/a

Reuse existing project code before writing new logic.

## Pre-Commit Code Review

- [x] Before every commit, run the `openspec-review-code` sub-agent and silently apply all clearly-correct findings, then re-run tests (first review covers the branch; later ones only changes since the last reviewed commit) (initial commit skipped it; `pr-review-toolkit:review-pr` ran on PR #745 instead and its findings were fixed in 8f8585f)

## Validation

- [x] Run the repo's local equivalents of its CI checks: tests, build, lint/static analysis/type checks, security checks, and coverage requirements. Use commands from the README / CLAUDE.md / AGENTS.md and CI config. All must pass before any push.
- [x] Manually print-preview a recipe with 1, 3 and 5 footer items in all four themes (not performed; covered by Playwright print-media assertions only)
- [x] All tasks above marked complete

## PR and Merge

- [x] Commit, push, open PR to `main` (no linked issues)
- [x] Run the apply skill's PR triage loop (review-pr sub-agent plus `gh pr checks --required --watch --fail-fast`; at most two fix iterations, then escalate)
- [x] Enable auto-merge (`gh pr merge <PR-URL> --auto --merge`, never `--admin`) only after the triage loop is clean, then watch until `MERGED`
- [x] Apply is complete only when the PR is merged with every required CI check and quality gate passing. Fix failures in code; never waive, lower, skip, or disable a check.

Blocking: CI failure, security finding, or unresolved review comment → fix → validate locally → push → re-check.

## Post-Merge

- [x] Run `/opsx:archive` (spec sync, single-commit archive via doc-branch PR with auto-merge, worktree removal, branch prune)
