## GitHub Issues

<!-- Not issue-driven. -->

## Why

- Problem statement: On mobile, the recipe detail header puts the title and the action buttons (Share, Print, Edit Recipe) side by side. The `shrink-0` actions take their full width, so the title wraps to one word per line and Edit Recipe is clipped.
- Why now / impact: Reported from a phone screenshot. It affects every recipe detail view on narrow screens.
- Current vs desired behavior: Today the header row is `flex items-start justify-between gap-4` at every width, inside `p-8` padding. Desired: below 1024px the title and actions stack in two rows with reduced padding. At 1024px and up the layout is unchanged.
- Constraints, assumptions, edge cases:
  - The actions wrapper is `print:hidden`, so print output must not change.
  - Actions may wrap on very narrow screens (~320px).
  - Non-owners see only Share and Print.
  - Reduced padding applies to the whole content container, not just the header.

## Scope

### In Scope

- Stack title/source above the actions below the `lg` (1024px) breakpoint in `RecipeDetail`.
- Change content padding from `p-8` to `p-4 lg:p-8`.
- Allow the actions row to wrap (`flex-wrap`).
- Update or add component tests for the responsive classes.

### Out of Scope (non-goals)

- Redesigning the buttons or the rest of the detail page.
- Changing print layout or cookbook print/TOC pages.
- Changing the breakpoint of other pages.

## What Changes

### New Capabilities

- recipe-detail-responsive-header — the recipe detail header stacks title and actions below 1024px, with reduced content padding, and stays side by side at 1024px and up.

### Modified Capabilities

- None.

## Risks

- Risk / impact / mitigation: Existing tests may assert on the old classes. Mitigation: update them test-first. Reduced padding could affect other `RecipeDetail` consumers (cookbook print pages). Mitigation: the `lg:p-8` value matches the old padding at 1024px and up, and print pages are checked in the existing print tests.

## Open Questions

- No unresolved ambiguity exists. The breakpoint (`lg`) and the padding reduction were confirmed in the explore session.

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
