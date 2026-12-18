# Tasks

Process (worktree, issue lifecycle, pre-commit review, PR triage, archive) is defined in `skills/openspec-apply-change` and `skills/openspec-archive-change`. Follow them; do not restate them here.

Ownership: Implementer: | Reviewer(s): | Required approvals:

## Preparation

- [ ] Enter the change's worktree `.worktrees/responsive-recipe-detail-header` and confirm the branch is pushed to remote

## Preflight

- [ ] Verify `pr-review-toolkit:review-pr` is available; if not, halt and ask the user to install it

## Execution

Write the failing test first.

- [ ] 1. Add failing class assertions for the stacked header row and responsive padding in `RecipeDetail.test.tsx`, then update `RecipeDetail.tsx` (`p-4 lg:p-8`, `flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-4`) — verify: `npx vitest run src/components/recipes`; tests: T1, T2, T3
- [ ] 2. Add a failing assertion for `flex-wrap` on the actions div, then add it in `src/routes/recipes/$recipeId.tsx` — verify: `npx vitest run src/routes/recipes`; tests: T4
- [ ] 3. Manually check 320px, 375px, 768px and 1024px, and print preview — verify: no clipped buttons, print unchanged; tests: T5, T6

## Pre-Commit Code Review

- [ ] Run `openspec-review-code` before every commit and apply the clearly-correct findings (apply skill, step 8)

## Validation

- [ ] Run the repo's CI-equivalent checks (tests, build, lint/static analysis, security, coverage) and make them pass before pushing (apply skill, step 7)

## PR and Merge

- [ ] Open the PR (not issue-driven, no `Closes #N`)
- [ ] Drive it to merge with the `pr-reviewer` skill

## Traceability

- Header stacks below 1024px -> Narrow viewport stacks, Wide viewport side by side -> task 1
- Reduced padding below 1024px -> Padding changes with layout -> task 1
- Actions wrap on very narrow screens -> 320px viewport -> task 2
- Print output unchanged -> Print hides actions -> task 3

## Post-Merge

- [ ] Run `/opsx:archive`
