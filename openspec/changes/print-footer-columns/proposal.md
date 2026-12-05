## GitHub Issues

<!-- Not issue-driven. -->

## Why

- Problem statement: the printed footer row joins every footer-placed element into one left-aligned string (`Prep: 10 min · Serves: 4 · Soups`) with the cookbook page number (`#N`) pushed right. With several footer items the footer looks crowded on the left and unbalanced.
- Why now / impact: users can place up to five elements in the footer (Prep, Cook, Servings, Difficulty, Category); cookbook print adds `#N`. Spreading them across the width makes the printed page cleaner and easier to scan.
- Current vs desired behavior:
  - Current: one `<span>` with items joined by ` · ` on the left; `#N` right.
  - Desired: each item (including `#N`) is its own column. With n items there are n columns; the first floor(n/2) are left-aligned, the last floor(n/2) right-aligned, and for odd n > 1 the middle one is centered. n = 1 is left-aligned.
- Constraints, assumptions, edge cases:
  - `#N` counts as an item and is always last, so the maximum is 6 (5 meta items + `#N`). The 5-item pattern from the request extends to 6 as 3 left / 3 right.
  - Item order stays fixed (existing meta order, then `#N`). The order is built in one place so user-defined ordering can be added later without changing the layout.
  - Applies to both standalone recipe print and cookbook print (both render `RecipeDetail`).
  - Columns use `1fr` tracks, which grow past equal width when an item needs more room (automatic min-content floor). A stricter never-wrap sizing is deferred unless print testing shows poor wrapping.

## Scope

### In Scope

- Per-item footer columns with position-based alignment (pure helper plus grid rendering in `RecipeDetail`).
- Updating the `Print footer row` requirement and the footer-related wording in FR3 of the `recipe-print-meta` spec.
- Updating unit, route and e2e tests that assert the old joined-string footer.

### Out of Scope (non-goals)

- User-configurable item order.
- Changing the header meta line (still joined with ` · `).
- Changing which elements can be placed in the footer, or the preferences UI.
- Never-wrap / max-content column sizing.

## What Changes

- `RecipeDetail` footer row renders one element per item in a CSS grid (`repeat(n, 1fr)`), aligned by position. The joined `print-footer-items` span is removed; each item gets `data-testid="print-footer-item"`, and the `#N` content is wrapped in a `data-testid="print-footer-node"` span inside its cell.
- New pure helper `footerAlignments(count)` returning `'left' | 'center' | 'right'` per position.
- `openspec/specs/recipe-print-meta/spec.md`: MODIFIED `Print footer row` and `FR3` requirements.

### Capabilities

#### New Capabilities

None.

#### Modified Capabilities

- `recipe-print-meta`: footer row layout changes from a joined left string plus right `#N` to per-item columns with position-based alignment.

## Risks

- Existing tests assert the joined footer string and the `print-footer-items` test id; they must be rewritten. Mitigation: listed explicitly in tasks and tests.
- Long values (e.g. a long category name) with up to 6 columns could wrap awkwardly on print. Mitigation: `1fr` tracks size up to content min-content; revisit sizing if print review shows problems.
- Print layout is only partially verifiable in jsdom. Mitigation: Playwright print-media assertions on computed grid columns and text alignment.

## Open Questions

- None unresolved. Order customization and strict content sizing are deliberately deferred (not blockers for apply: no).

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
