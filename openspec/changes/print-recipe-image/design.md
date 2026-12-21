## Context

- `src/components/recipes/RecipeDetail.tsx` is shared by `/recipes/:id` and `/cookbooks/:id/print`. It renders `CardImage` (`h-96`, inner `img` `w-full h-full object-cover`) above the title.
- `src/styles/print.css` (`@media print`) has a global `img { max-width: 100% !important; height: auto !important; object-fit: contain !important; break-inside: avoid }`. `!important` beats the Tailwind `h-full`/`object-cover` classes, so a portrait image prints at natural height, overflows the non-clipping `h-96` wrapper, and covers the content after it.
- Print preferences: `src/lib/printPreferences.ts` (`PrintPreferences`, `DEFAULT_PRINT_PREFERENCES`, `resolvePrintPreferences`), Better-Auth `additionalFields` in `src/lib/auth.ts`, settings toggles in `src/components/account/PreferencesSection.tsx` (`PRINT_PREFERENCE_TOGGLES`). The four existing boolean toggles have no per-field validator; the placement fields use zod validators.
- `resolveShown` treats anything except strict `false` as shown (default on). The new field needs the opposite default.

## Goals / Non-Goals

- Goals: fix the overlap; add the opt-in preference; one layout for single-recipe and cookbook print; keep screen rendering unchanged.
- Non-goals: see proposal (no per-print choice, no data migration, no server image processing).

## Decisions

### Decision 1: `printShowImage` preference, default off, strict-true resolution

- Chosen: add `printShowImage: boolean` to `PrintPreferences` (default `false` in `DEFAULT_PRINT_PREFERENCES`), an `additionalFields` entry (`type: "boolean"`, `defaultValue: false`, `required: false`), and a `resolveShownOptIn(value) => value === true` helper used by `resolvePrintPreferences`. Add `{ key: "printShowImage", label: "Recipe Image" }` to `PRINT_PREFERENCE_TOGGLES`; widen `PrintToggleKey` if needed.
- Alternatives: reuse `resolveShown` (rejected: missing values would turn images on for every existing user before migration); per-print choice in `PrintButton` (rejected in exploration).
- Proposal element addressed: new preference, default off, migration handled separately.
- Requirements and testability:
  - Functional: missing, `null`, `undefined`, non-boolean, anonymous and pre-migration sessions resolve to `false`; only `true` resolves to `true`. Unit tests in `src/lib/__tests__/printPreferences.test.ts`; field default covered in the `auth-config` and `auth-print-placement` integration tests.
  - Non-functional: existing four toggles keep their default-on behavior (regression tests).
- Settings label: "Recipe Image" (Title Case, matches sibling labels; no emoji).

### Decision 2: Separate print-only image row; screen image hidden in print

- Chosen: keep the existing screen `CardImage` but add `print:hidden` to it. Add a second element rendered only when `printPreferences.printShowImage && recipe.imageUrl`, with `hidden print:block`, placed immediately after the title/source wrapper row (`data-testid="title-source-wrapper"`'s parent row) and before tags, meta and sections. The print copy has `data-testid="recipe-print-image"`.
- Alternatives: one element repositioned with CSS (rejected: the screen image sits in a different DOM position, above the padded content, so moving it needs `order`/absolute tricks and breaks both layouts); changing the screen position (rejected: screen layout must not change).
- Trade-off: the same `src` is in the DOM twice. The browser requests it once and caches it; use `loading="lazy"` is not needed because print needs it loaded. Acceptable.
- Proposal element addressed: own row directly below the title; screen unchanged; off means no image in print.
- Requirements and testability: component tests assert (a) screen image has `print:hidden`, (b) print row present only when preference is on and image exists, (c) print row follows the title/source row in DOM order, (d) absent with the preference off or no `imageUrl`. Class assertions are used because jsdom does not evaluate print media; the real layout check is in e2e (Decision 4).

### Decision 3: Print CSS scoped to a dedicated class, fixed height, center crop

- Chosen: print row wrapper gets class `recipe-print-image`; in `print.css` add, after the global `img` rule:

  ```css
  .recipe-print-image {
    height: 6.5cm;
    margin: 0.25cm 0 0.4cm;
    overflow: hidden;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .recipe-print-image img {
    width: 100% !important;
    height: 100% !important;
    max-width: none !important;
    object-fit: cover !important;
    object-position: center !important;
  }
  ```

  `.recipe-print-image img` (class + element) has higher specificity than the bare `img` rule, so both `!important` declarations resolve in its favor. `object-fit: cover` with `object-position: center` crops equally from top and bottom of a portrait image and equally left and right of a very wide one.
- Alternatives: remove the global `img` rule (rejected: it protects other images, such as markdown/notes content); `max-height` instead of fixed height (rejected: requested fixed height and consistent layout).
- Height 6.5cm sits in the requested 6 to 7 cm range and leaves most of an A4/Letter page (about 25cm usable) for text; adjust in implementation if e2e shows it does not meaningfully reduce two-page recipes.
- Proposal element addressed: fixed height, center crop, no page split, no overlap.
- Requirements and testability: e2e in print media (`page.emulateMedia({ media: 'print' })`) with a tall portrait fixture image: the wrapper's bounding box height is within 6 to 7 cm (about 227 to 265 CSS px at 96dpi); the img's computed `object-fit` is `cover` and `object-position` is `50% 50%`; the wrapper's box does not intersect the ingredients or instructions boxes; the title box's bottom is at or above the wrapper's top. A cookbook print e2e repeats the overlap check.
- Non-functional: no change to non-image print rules; `print-suppression` card-chrome rules unaffected.

### Decision 4: Cookbook print needs no separate path

- Chosen: `printPreferences` already flows from the route into `RecipeDetail` in both print surfaces, so the preference and layout apply to both with no extra wiring beyond confirming the cookbook print route passes the resolved preferences (it already does for the other toggles).
- Proposal element addressed: applies to single-recipe and cookbook print; extra page accepted.
- Requirements and testability: `CookbookPrintPage.test.tsx` gains a case with `printShowImage: true` asserting each recipe with an image renders the print row, and one with the default asserting none do.

## Risks / Trade-offs

- Strict-true default is the one place the preference differs from its siblings. Mitigation: a named helper (`resolveShownOptIn`) and unit tests for every non-`true` input.
- `!important` specificity battle with the global `img` rule. Mitigation: scoped selector and the e2e bounding-box test, which would fail on a regression.
- Fixed height crops photos. Accepted: the requester chose cover and center crop.
- Cookbook page counts may grow when users opt in. Accepted in the proposal.

## Rollback / Mitigation

- Trigger: print regressions or unexpected images printing.
- Steps: revert the change (no stored-data change is required because the new user field is optional with a default; extra stored values are ignored). Users who already toggled it keep an unused field.
- Data migration: none in this change; the user handles migration of existing records.
- Verification after rollback: print a recipe with an image; confirm behavior matches the pre-change baseline.

## Operational Blocking Policy

- Blocked CI, security scans or required reviews: fix the finding rather than waive it. If a check is blocked for more than one working day, escalate to the repository owner. No Verity or CI hook is disabled to get past a failure.

## Open Questions

- None blocking. Final print height (6.5cm proposed) can be tuned during implementation against real printouts.
