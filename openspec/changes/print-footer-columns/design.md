## Context

- `RecipeDetail.tsx` builds `footerItems: string[]` via `printMetaItems('footer', ...)` and renders one joined span plus an optional `printFooter` node (`ml-auto`) inside `.print-footer-row` (`hidden print:flex ... justify-between`).
- `printFooter` is a `ReactNode` supplied by `src/routes/cookbooks.$cookbookId_.print.tsx` (the `#N` label); it is falsy when the recipe has no page number.
- `.print-footer-row` in `src/styles/print.css` only sets `break-inside: avoid`.

## Goals / Non-Goals

- Goals: alignment rule isolated in a pure, unit-testable function; no change to when the row renders; theme tokens preserved.
- Non-goals: see proposal.

## Decisions

### Decision 1: Pure alignment helper

- Chosen: `footerAlignments(count): ('left' | 'center' | 'right')[]` in `src/lib/printFooterLayout.ts`. With `h = floor(count / 2)`: index `< h` is left, index `>= count - h` is right, otherwise center; `count === 1` yields left. Alternatives: CSS-only `:nth-child` rules per count (rejected: 6 count variants, hard to test); two flex groups (rejected: the request asks one column per item).
- Proposal element addressed: position-based alignment rule.
- Requirements and testability: functional; exhaustively unit-tested for counts 0-6. Spec scenarios: "Two items", "Three items", "Four items", "Five items", "Six items", "Single item".

### Decision 2: Per-item grid rendering

- Chosen: footer row becomes `hidden print:grid` with inline `style={{ gridTemplateColumns: \`repeat(${n}, 1fr)\` }}` (n is dynamic, so inline style rather than Tailwind classes). Each item is a `<span data-testid="print-footer-item">` with `text-left | text-center | text-right`. Existing classes (border, gap, muted color token, `break-inside-avoid`) are kept. `1fr` tracks have an automatic min-content floor, giving the "grow for content when needed" behavior. Alternative: `auto` columns with `justify-content: space-between` (rejected: spacing not even, centered item drifts).
- Proposal element addressed: per-item columns; column sizing.
- Requirements and testability: non-functional print fidelity; verified in Playwright print media via computed `grid-template-columns` count and `text-align`. Scenario: "Footer is print-only", "Items share equal columns".

### Decision 3: `#N` is the last item, built from one ordered array

- Chosen: build `footerCells: ReactNode[]` as meta item strings followed by `printFooter` when truthy; the row renders when the array is non-empty. The `#N` content is wrapped in an inner `data-testid="print-footer-node"` span inside its `print-footer-item` cell. Cells are keyed by `PrintMetaKey` (`footer-node` for `#N`), never by display text. A future user-defined order only changes how this array is built.
- Proposal element addressed: `#N` counts as an item; future ordering.
- Requirements and testability: scenarios "Footer items combined with cookbook page number" and "Cookbook with no footer items".

## Risks / Trade-offs

- Dynamic inline style bypasses Tailwind, but the column count cannot be expressed statically. See proposal for wrapping risk.

## Rollback / Mitigation

- Trigger: print regression reported after release. Steps: revert the PR (single component plus helper plus spec). No data migration. Verify by printing a recipe with 1 and 3 footer items.

## Operational Blocking Policy

- If CI checks (including quality gates and coverage) fail: fix in code; never waive or lower a gate; pause and ask if a gate looks wrong.
- If security checks fail: fix before merge; escalate to the user if a finding is a false positive.
- If required reviews are blocked/stale: re-request review; after two fix iterations, escalate to the user.
- Escalation path and timeout: user decides; no auto-merge past an unresolved thread.

## Open Questions

- None.
