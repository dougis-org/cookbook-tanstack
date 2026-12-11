# Proposal

## Why

Users can choose whether Category, Difficulty, Servings, Prep time and Cook time print in the header, the footer, or not at all, but the order within each zone is hardcoded (Prep, Cook, Servings, Difficulty, Category). Because footer alignment is positional (left / center / right), users cannot put Servings on the right and Category on the left, or place a third element in the center, without a way to reorder. Issue #753 asks for a user-defined order that applies to both recipe and cookbook printing.

## What Changes

- Add a per-user **print element order**: one global ordering of the five configurable elements, stored as a single `printElementOrder` field (comma-separated keys) on the Better-Auth user.
- Replace the hardcoded `PRINT_META_ORDER` in `RecipeDetail.tsx` with the resolved user order. The header and footer each render the elements placed in that zone, in the global order. Footer alignment stays positional, so order determines left / center / right.
- Add a drag-and-drop sortable list to the Print Preferences section of the account page. All five elements are always listed and movable, each with a drag handle and its existing Header / Footer / None control. Order and placement are independent: an element set to `none` stays in the list and keeps its position; it simply does not print. Reordering supports pointer, touch and keyboard, following the same dnd-kit approach as chapters in cookbooks.
- Resolve the stored value defensively: unknown or duplicate keys are dropped, missing keys are appended in the default order, and anything unparseable falls back to the default order. Existing users have no value and get today's order, so no migration is needed.
- Server-side validation rejects a malformed `printElementOrder` before persistence.
- `Added by:` (header) and the cookbook `#page` label (footer) are not configurable and stay pinned last in their zones.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `print-preferences`: adds the stored element order, its server-side validation and default-safe resolution, and the sortable order UI on the account settings page.
- `recipe-print-meta`: the header line and footer row render elements in the user's order instead of the fixed order; pinned items stay last.

## Impact

- `src/lib/printPreferences.ts`: new order key list, default order, `printOrder` on `PrintPreferences`, order sanitiser used by `resolvePrintPreferences`.
- `src/lib/auth.ts`: new `printElementOrder` additional field with an input validator.
- `src/components/recipes/RecipeDetail.tsx`: `printMetaItems` orders by `printPreferences.printOrder`.
- `src/components/account/PreferencesSection.tsx`: sortable list with dnd-kit pointer, touch and keyboard sensors; `updateUser` payload includes `printElementOrder`.
- Tests: unit (resolution/sanitising), component (RecipeDetail order, Preferences reorder and save), e2e (print order, and the reversed-footer example).
- No new dependencies (`@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` are already installed); no data migration; no change to screen rendering.

## GitHub Issues

- Closes #753
