# Tasks

Work from `.worktrees/print-element-order`. Follow TDD per `AGENTS.md`: write the failing test first, then the code. Run tests with `TEST_MONGODB_URI="mongodb://127.0.0.1:27017/?directConnection=true"` if mongodb-memory-server cannot start.

## 1. Order model and resolution (`src/lib/printPreferences.ts`)

- [x] 1.1 Add failing unit tests in `src/lib/__tests__/printPreferences.test.ts` for `resolvePrintOrder` and `resolvePrintPreferences().printOrder`: default order, stored order honored, unknown/duplicate dropped, missing appended in default order, non-string/undefined/anonymous/null session returns default, never throws, always five unique keys. Verify they fail.
- [x] 1.2 Add `DEFAULT_PRINT_ORDER` (Prep, Cook, Servings, Difficulty, Category), `resolvePrintOrder`, and `printOrder: PrintPlacementKey[]` on `PrintPreferences` and `DEFAULT_PRINT_PREFERENCES`; wire into `resolvePrintPreferences`. Verify the 1.1 tests pass and `npx tsc --noEmit` is clean.

## 2. Persistence and validation (`src/lib/auth.ts`)

- [x] 2.1 Add failing tests in `src/lib/__tests__/auth-config.test.ts` and `src/lib/__tests__/auth-print-placement.integration.test.ts` (follow its pattern): `printElementOrder` field exists with no stored default; a valid permutation is accepted and stored; unknown key, duplicate, missing key and non-string are rejected and the stored order is unchanged. Verify they fail.
- [x] 2.2 Add the `printElementOrder` string additional field with an input validator built from the exported key list. Verify the 2.1 tests pass.

## 3. Print rendering (`src/components/recipes/RecipeDetail.tsx`)

- [x] 3.1 Add failing tests in `src/components/recipes/__tests__/RecipeDetail.test.tsx`: header follows custom order; default order unchanged; order applies per zone; `none` elements omitted; footer alignment swaps when order is reversed; a third element ordered between two lands in the center; `Added by` stays last in the header; `printFooter` node stays last in the footer. Verify they fail.
- [x] 3.2 Replace `PRINT_META_ORDER` with `prefs.printOrder` in `printMetaItems`. Verify the 3.1 tests and the existing `RecipeDetail`, `printFooterLayout`, `CookbookPrintPage` and `cookbooks.$cookbookId_.print.footer` tests pass.

## 4. Preferences UI (`src/components/account/PreferencesSection.tsx`)

- [x] 4.1 Add failing tests in `src/components/account/__tests__/PreferencesSection.test.tsx`: all five rows render in stored order including `none` rows; keyboard reorder (Space, arrow, Space) moves a row; handles have per-element accessible names; a `none` row is movable and keeps its placement; save sends `printElementOrder` as a comma-separated string plus the placements and no array `printOrder` key; save failure shows an error and keeps the user's order. Verify they fail.
- [x] 4.2 Replace the static placement rows with a sortable list mirroring cookbook chapters (`DndContext`, `PointerSensor`, `KeyboardSensor` with `sortableKeyboardCoordinates`, `verticalListSortingStrategy`, `arrayMove`, `GripVertical` handle with `touch-none`). Keep each row's Header / Footer / None radio group and the layout sketch. Use `--theme-*` tokens only, no emoji, Title Case labels per `design-system/CLAUDE.md`.
- [x] 4.3 Serialise on save in `handleSave`: send `printElementOrder: printOrder.join(",")` and omit the array. Verify the 4.1 tests pass.
- [x] 4.4 Add one line of helper copy stating that footer position sets left, center and right. Verify the copy renders in the component test.

## 5. End-to-end and docs

- [x] 5.1 Extend `src/e2e/print-preferences.spec.ts`: reorder via keyboard on `/account`, save, reload and confirm the order persists; print preview shows Servings left and Category right when ordered that way, and a third element between them lands in the center. Verify with `npx playwright test src/e2e/print-preferences.spec.ts`.
- [x] 5.2 Update `docs/` (search for existing print preferences or `printCategory` docs) and `docs/database.md` if it lists user fields, to describe `printElementOrder`. Verify with `git grep -n printElementOrder docs`.

## 6. Integration checks

- [x] 6.1 Run `npm run test`, `npx tsc --noEmit`, `npm run build`, and the print Playwright specs; all pass. Run `openspec validate print-element-order --strict`.
- [x] 6.2 Verify touch drag of a handle at mobile width with touch emulation (done via Playwright at 390px; passes with `PointerSensor` and a `touch-none` handle, so no `TouchSensor` was needed per design.md Risks). The four-theme visual check is not part of this task; it is tracked under Workflow follow-up.
- [x] 6.3 Run the `openspec-review-code` skill on the diff and fix findings before opening the PR (closes #753).

## Workflow follow-up

- Open a PR from `print-element-order` with auto-merge enabled; address review comments and wait for quality gates.
- Archive the change after merge.
- Done (2026-12-11, manual check by the repo owner): the Preferences page and print preview pass in all four themes (dark, dark-greens, light-cool, light-warm).
