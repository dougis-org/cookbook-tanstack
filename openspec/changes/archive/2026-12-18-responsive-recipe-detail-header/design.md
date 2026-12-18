## Context

- `src/components/recipes/RecipeDetail.tsx` (~L222-255) renders the content container (`p-8`) and a header row (`flex items-start justify-between gap-4 mb-4`). The row holds the title/source wrapper (`flex-1`) and the actions wrapper (`shrink-0 print:hidden`, `data-testid="actions-wrapper"`).
- `src/routes/recipes/$recipeId.tsx` (~L140) passes the actions: a `flex items-center gap-2 print:hidden` div with Share, Print and (owner only) Edit Recipe.
- Tailwind 4, mobile-first. `lg` = 1024px.

## Goals / Non-Goals

- Goals: see proposal.
- Non-goals: see proposal. No new components, props or dependencies.

## Decisions

### Decision 1: Stack header row below `lg`

- Chosen: `flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-4 mb-4`. Alternatives: `sm`/`md` breakpoint (rejected: the user chose 1024px; long titles are still squeezed at 768px). Container queries (rejected: over-engineered).
- Proposal element addressed: stack title and actions below 1024px.
- Requirements and testability: functional. Class assertions in `RecipeDetail.test.tsx` on the row (`flex-col`, `lg:flex-row`). jsdom does not evaluate media queries, so class assertions plus a manual or Playwright viewport check.

### Decision 2: Responsive padding

- Chosen: container `p-4 lg:p-8`. Rationale: the padding drops with the layout change and gives the title more width. At `lg` and up it is identical to today.
- Proposal element addressed: reduced padding.
- Requirements and testability: functional. Class assertion `p-4` and `lg:p-8`.

### Decision 3: Wrapping actions

- Chosen: add `flex-wrap` to the actions div in the route. Rationale: on ~320px screens the three buttons may not fit in one row. Remove `shrink-0` on the wrapper only if it blocks wrapping (verify visually).
- Proposal element addressed: allow the actions row to wrap.
- Requirements and testability: functional. Class assertion in the route test, and a visual check at 320px.

## Risks / Trade-offs

- Class-based tests don't prove rendered layout. Mitigation: a manual viewport check at 375px, 768px and 1024px, and an optional Playwright viewport test.
- Print layout: the actions wrapper stays `print:hidden`. The title wrapper keeps its `print:flex-row` classes. Mitigation: run the existing print tests.

## Rollback / Mitigation

- Trigger: a visual regression at 1024px or wider, or in print. Steps: revert the PR. There is no data migration. Verify: the old classes are restored and the tests pass.

## Operational Blocking Policy

- Blocked CI, security or required reviews: escalate to the user after one fix attempt, or after a 24h timeout. Never waive a check.

## Open Questions

- None.
