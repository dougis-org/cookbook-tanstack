## GitHub Issues

<!-- Not issue-driven. -->

## Why

- Problem statement: Printing a recipe that has an image produces a broken page. In print, the image renders at its natural height and overlaps the title, ingredients and instructions (observed with a portrait phone photo). Users also have no way to leave the image out of a print.
- Why now / impact: Many photos come from phones (portrait), so the overlap hits real recipes and makes the printout unreadable. Printing images also costs ink and paper, and most printed recipes only need the text.
- Current vs desired behavior:
  - Current: `RecipeDetail` renders `CardImage` (`h-96`, `w-full h-full object-cover`) above the title. `print.css` sets `img { height: auto !important; object-fit: contain !important }`, which overrides the `h-full`/`object-cover` classes. The portrait image prints at natural height, overflows its 24rem wrapper (which does not clip) and covers the content below.
  - Desired: The image is off in print by default. A per-user `printShowImage` preference, alongside the other print toggles, turns it on. When on, it prints in its own full-width row directly below the title/source row, at a fixed height, cropped equally top and bottom, and never split across pages. Screen layout is unchanged.
- Constraints, assumptions, edge cases:
  - `RecipeDetail` is shared by single-recipe print and cookbook print, so one preference and one layout cover both.
  - Image is smaller in print than on screen, on every page, to reduce two-page recipes. An image that pushes a recipe onto a second page is acceptable.
  - Default is `false` (off), unlike the existing `printShow*` toggles, which resolve missing values to `true`. Existing users' stored data is migrated by the user separately, so this change does not include a data migration. Until then, a missing value must resolve to off.
  - Recipes without an image render exactly as before.
  - `print-suppression` already says the header image must not overflow its container in print; this change makes that true.

## Scope

### In Scope

- New `printShowImage` boolean user preference (default `false`): Better-Auth `additionalFields` in `src/lib/auth.ts`, `PrintPreferences` and `resolvePrintPreferences` in `src/lib/printPreferences.ts`, and a toggle in `PreferencesSection.tsx`.
- Server-side validation for the new field, matching how the other print fields are validated.
- `RecipeDetail`: hide the screen image in print; when `printShowImage` is on and the recipe has an image, render a print-only image row directly after the title/source row.
- `print.css`: fixed-height, `object-fit: cover`, centered (`object-position: center`), `break-inside: avoid`, scoped so the global `img` print rule no longer breaks the recipe image.
- Applies to `/recipes/:id` print and `/cookbooks/:id/print`.
- Tests first: unit tests for preference resolution, component tests for `RecipeDetail`, and an e2e print check.

### Out of Scope (non-goals)

- Per-print "include image" choice in the print button or dialog.
- Data migration of existing user records (handled by the user).
- Changing the on-screen image size or position.
- Image processing, resizing or cropping on the server.
- Cookbook cover images, recipe card thumbnails, or other images.

## What Changes

### New Capabilities

- print-recipe-image — print layout of the recipe image: hidden in print by default, placement directly below the title/source row, fixed height, center crop, no page split, no overlap with content.

### Modified Capabilities

- print-preferences — adds the `printShowImage` preference (storage, default off, resolution for missing/anonymous sessions, server validation, settings UI toggle).
- None other. `print-suppression` already says the header image must render without overflow in print; the new `print-recipe-image` capability makes that guarantee testable (its main spec has no parsed requirements, so it is not modified here).

## Risks

- Risk: `printShowImage` defaults to `false` while `resolveShown` defaults to `true` for other fields; reusing it would silently turn images on. Impact: images print for users who never opted in. Mitigation: resolve it with a strict `=== true` check and cover missing, null, non-boolean and anonymous cases in tests.
- Risk: The global `img` print rule (`height: auto !important`) still wins over the new classes. Impact: the overlap bug persists. Mitigation: scope the new rule by selector specificity or a dedicated class, and assert in an e2e print-media test that the image bounding box is the fixed height and does not intersect the title or ingredients.
- Risk: A taller header pushes more recipes onto a second page, especially in cookbook print where each recipe starts a new page. Impact: longer printouts and shifted cookbook page numbers. Mitigation: accepted by the requester; image is smaller than on screen and off by default.
- Risk: Duplicate image markup (screen image plus print-only image) loads the image twice. Impact: minor extra request. Mitigation: same `src` is browser-cached; design weighs a single element repositioned with CSS against two elements.

## Open Questions

- No unresolved ambiguity exists. Decisions confirmed in exploration: Option A (account preference), default off, fixed print height, `object-cover` centered (equal top and bottom crop), no page split, same compact layout on every page, migration handled by the user. The exact print height (about 6 to 7 cm) is a design detail, settled in `design.md`.

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
