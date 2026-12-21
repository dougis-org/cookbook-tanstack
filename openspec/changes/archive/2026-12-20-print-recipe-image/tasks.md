# Tasks

Process (worktree, issue lifecycle, pre-commit review, PR triage, archive) is defined in `skills/openspec-apply-change` and `skills/openspec-archive-change`. Follow them; do not restate them here.

Ownership: Implementer: | Reviewer(s): | Required approvals:

## Preparation

- [x] Enter the change's worktree `.worktrees/print-recipe-image` and confirm the branch is pushed to remote

## Preflight

- [x] Verify `pr-review-toolkit:review-pr` is available; if not, halt and ask the user to install it

## Execution

Write the failing test first. One checkbox per task, naming its verification and `tests.md` cases.

- [x] 1. Write failing unit tests for `printShowImage` resolution (default false, strict-true, missing/null/non-boolean/anonymous, other toggles unchanged) in `src/lib/__tests__/printPreferences.test.ts` — verify: tests fail for the right reason; tests: T1, T2, T3
- [x] 2. Add `printShowImage` to `PrintPreferences`, `DEFAULT_PRINT_PREFERENCES` and `resolvePrintPreferences` using a strict-true helper in `src/lib/printPreferences.ts` — verify: `npx vitest run src/lib/__tests__/printPreferences.test.ts` passes; tests: T1, T2, T3
- [x] 3. Write failing auth-config/integration test for the new `additionalFields` entry and that it persists independently — verify: fails before change; tests: T4
- [x] 4. Add `printShowImage` (`boolean`, `defaultValue: false`, `required: false`) to `src/lib/auth.ts` — verify: `auth-config` and `auth-print-placement` tests pass; tests: T4
- [x] 5. Write failing `PreferencesSection` tests for the "Recipe Image" toggle (render, toggle, save success, save failure keeps state) — verify: fails before change; tests: T5, T6
- [x] 6. Add the toggle to `PRINT_PREFERENCE_TOGGLES` in `src/components/account/PreferencesSection.tsx` and widen `PrintToggleKey` if needed — verify: `PreferencesSection` tests pass; tests: T5, T6
- [x] 7. Write failing `RecipeDetail` tests: screen image has `print:hidden`; print row present only when preference on and image exists; row follows the title/source row; absent for default, anonymous and no-image cases; screen layout unchanged — verify: fails before change; tests: T7, T8, T9, T10, T11
- [x] 8. Implement in `src/components/recipes/RecipeDetail.tsx`: add `print:hidden` to the screen `CardImage`; add the print-only `recipe-print-image` row (`hidden print:block`, `data-testid="recipe-print-image"`) after the title/source row, gated on `printPreferences.printShowImage && recipe.imageUrl` — verify: `npx vitest run src/components/recipes` passes; tests: T7, T8, T9, T10, T11
- [x] 9. Write failing `CookbookPrintPage` tests for `printShowImage` on and off — verify: fails before change; tests: T12
- [x] 10. Confirm the cookbook print route passes resolved preferences to `RecipeDetail` and make `CookbookPrintPage` tests pass (wire through only if missing) — verify: `npx vitest run src/components/cookbooks` passes; tests: T12
- [x] 11. Write a failing Playwright print-media test with a tall portrait fixture image: row height 6 to 7 cm, `object-fit: cover`, `object-position: 50% 50%`, no bounding-box overlap with title/ingredients/instructions, `break-inside: avoid`, none rendered when preference is off, same checks on the cookbook print page — verify: fails before CSS change; tests: T13, T14, T15, T16
- [x] 12. Add `.recipe-print-image` and `.recipe-print-image img` rules to `src/styles/print.css` per design Decision 3 — verify: `npm run test:e2e` print specs pass; tests: T13, T14, T15, T16
- [x] 13. Update docs: mention the Recipe Image print preference where print preferences are documented (search `docs/` for print preferences) — verify: docs reference `printShowImage` and its default off; tests: none
- [x] 14. Manually print a portrait-photo recipe in Chrome with the preference on and off, in at least `dark` and `light-warm` themes, and confirm no overlap — verify: visual check, matches the layout in the design; tests: T13

## Pre-Commit Code Review

- [x] Run `openspec-review-code` before every commit and apply the clearly-correct findings (apply skill, step 8)

## Validation

- [x] Run the repo's CI-equivalent checks (tests, build, lint/static analysis, security, coverage) and make them pass before pushing (apply skill, step 7)

## PR and Merge

- [x] Open the PR with a description of the change (no linked issue)
- [x] Drive it to merge with the `pr-reviewer` skill

## Traceability

- Recipe image hidden in print by default -> Default preference prints no image; Anonymous viewer prints no image; Recipe without an image is unchanged -> tasks 7, 8, 11, 12
- Opt-in image prints in its own row below the title -> Image row follows the title row; Image does not overlap content; Cookbook print uses the same layout -> tasks 7, 8, 9, 10, 11, 12
- Printed image has a fixed height and center crop -> Portrait image is cropped equally top and bottom; Global print image rule does not override the row -> tasks 11, 12
- Printed image is not split across pages -> Row avoids page break -> tasks 11, 12
- Screen image layout is unchanged -> Screen rendering is unaffected -> tasks 7, 8
- Print image preference storage and default -> New user defaults to no image; User opts in without affecting other preferences -> tasks 1 to 4
- Opt-in resolution for missing or invalid image preference -> Pre-migration session resolves to off; Non-boolean value resolves to off; Other preferences keep their defaults -> tasks 1, 2
- Recipe image toggle in Print Preferences settings -> User turns the image on and saves; Save failure keeps the toggle state -> tasks 5, 6
- Print image preference applies to single-recipe and cookbook print -> Preference on prints the image in cookbook print; Preference off omits the image in single-recipe print -> tasks 7 to 12

## Post-Merge

- [x] Run `/opsx:archive`
