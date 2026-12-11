# Design

## Context

See `proposal.md` for motivation. Current state:

- `PrintPreferences` (`src/lib/printPreferences.ts`) holds five per-element placements plus four section booleans. Fields are Better-Auth `additionalFields` in `src/lib/auth.ts`; placements validate with a zod enum.
- `RecipeDetail.tsx` orders header and footer items with a hardcoded `PRINT_META_ORDER`. Footer alignment comes from `footerAlignments(n)` by position only.
- `PreferencesSection.tsx` keeps `printPreferences` in state and saves with `authClient.updateUser({ theme, ...printPreferences })`. Spreading means any new state key is sent verbatim.
- Cookbook chapters already reorder with dnd-kit: `DndContext` + `SortableContext` (vertical strategy), `PointerSensor` + `KeyboardSensor` with `sortableKeyboardCoordinates`, `arrayMove`, and a `GripVertical` handle with `touch-none` and an `aria-label`.
- Better-Auth additional fields support scalar types only (`string`, `boolean`, ...), not arrays.

## Goals / Non-Goals

**Goals:**

- One global user-defined order that the header line and footer row both honor, for recipe and cookbook print.
- A sortable control that behaves like the chapter list (pointer, touch, keyboard).
- Safe for existing users and malformed data, with no migration.

**Non-Goals:**

- Separate orders per zone, or dragging between zones.
- Making `Added by` or the cookbook `#page` label movable.
- Changing footer alignment rules or `footerAlignments`.
- Changing screen (non-print) rendering.

## Decisions

### 1. Store the order as one comma-separated string field

`printElementOrder`, a `string` additional field, e.g. `printServings,printCategory,printPrepTime,printCookTime,printDifficulty`. No `defaultValue` is set on the field so existing and new users read as "absent" and resolve to the default order in code; this keeps the default in one place and needs no backfill.

Alternatives: a JSON array string (heavier to validate and read, no benefit); five numeric `printOrderX` fields (five fields to keep consistent, partial states possible); an array field (not supported by Better-Auth additional fields).

### 2. Resolve to a typed array; sanitise in one function

`PrintPreferences` gains `printOrder: PrintPlacementKey[]`. A pure `resolvePrintOrder(value: unknown)` splits a string on commas, trims, keeps known keys on first occurrence, appends missing keys in `DEFAULT_PRINT_ORDER`, and returns the default for any non-string input. `resolvePrintPreferences` calls it; it never throws and always returns all five keys exactly once. `DEFAULT_PRINT_ORDER` equals the current `PRINT_META_ORDER` so output is unchanged for users without a stored value. The key list is exported next to `PRINT_PLACEMENT_KEYS` and `RecipeDetail` imports it, removing the duplicate hardcoded list.

### 3. Server validation is strict; resolution is lenient

The `auth.ts` validator for `printElementOrder` accepts only a string that is a permutation of the five keys (split, length 5, no duplicates, all known). Strictness on write keeps bad data out; leniency on read tolerates anything that got in before or by another route. The validator reuses the same key list, mirroring how `placementSchema` is built from `PRINT_PLACEMENTS`.

### 4. `RecipeDetail` orders by iterating the resolved order

`printMetaItems` replaces its `PRINT_META_ORDER.filter(...)` with `prefs.printOrder.filter((key) => prefs[key] === zone)`. Header and footer both derive from the same array, so one order drives both. `Added by` and the `printFooter` node continue to be appended after the ordered items, which satisfies the pinned-last requirement without new code. `RecipeDetail` already receives `printPreferences` from both the recipe route and the cookbook print route, so no route changes are needed. The default prop `DEFAULT_PRINT_PREFERENCES` gains `printOrder`.

### 5. Sortable list mirrors the chapter implementation

`PreferencesSection` renders a `DndContext` with `closestCenter`, `PointerSensor` and `KeyboardSensor` (`sortableKeyboardCoordinates`) and a `SortableContext` with `verticalListSortingStrategy`, as in `cookbooks.$cookbookId.tsx`. Each row is a small `SortableElementRow` component holding the `GripVertical` handle (`touch-none`, `aria-label` naming the element), the label, and the existing Header / Footer / None radio group. This replaces the current static list of placement rows rather than adding a second list, so order and placement are edited in the same row.

The `touch-none` handle is what makes touch drag work with `PointerSensor`; a separate `TouchSensor` is not used, matching chapters. The decision is revisited only if manual touch testing shows it failing.

The placement radio group's arrow-key handling stays scoped to the group; the drag handle is a separate focus stop, so the two do not conflict.

### 6. Serialise the order when saving

State holds the order as an array, but `updateUser` must receive a string. `handleSave` builds the payload explicitly: `{ theme, ...printPreferences-without-printOrder, printElementOrder: printOrder.join(",") }`. An explicit step avoids sending an array under the wrong key. Load path: `resolvePrintPreferences(session)` already yields `printOrder`.

### 7. Rows for `none` elements stay in the list

Order and placement are independent state. Rows with None selected are not hidden, disabled or removed. A muted label style may signal "not printed", but this is purely visual and optional.

## Risks / Trade-offs

- **Touch drag unreliable with `PointerSensor` alone** → Same approach as chapters; the `touch-none` handle is the established workaround. Cover with a manual check and keep `TouchSensor` as a fallback if needed.
- **Order silently stale if a sixth element is added later** → Resolution appends missing keys, so a new element appears at the end for everyone. The validator must be updated alongside the key list; both derive from one exported constant.
- **Valid existing order rejected by the strict validator after a key rename** → Key renames are not planned; if they happen, add a read-side alias before tightening the validator.
- **Positional footer alignment surprises users** → Intended (see proposal). The settings copy can state that footer position sets left, center, right.
- **jsdom cannot drive dnd-kit pointer drags reliably** → Component tests use keyboard reordering; pointer reordering is covered by Playwright.

## Migration Plan

None. The field is optional with no stored default; absent values resolve to today's order. Deploy is a normal release. Rollback is a plain revert: a stored `printElementOrder` is ignored by older code and harmless.
