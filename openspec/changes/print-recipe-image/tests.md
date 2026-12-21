---
name: tests
description: Tests for the change
---

# Tests

Strict TDD per task: failing test first, minimal code to pass, refactor.

## Test Cases

- [x] T1 (task 1, scenario: Pre-migration session resolves to off): `resolvePrintPreferences` returns `printShowImage: false` for a session user with no `printShowImage` field, for no session, and for an anonymous session
- [x] T2 (task 1, scenario: Non-boolean value resolves to off): `printShowImage` resolves to `false` for `null`, `undefined`, `"true"`, `1` and `{}`, and to `true` only for strict `true`
- [x] T3 (task 1, scenario: Other preferences keep their defaults): with no print fields, the four section booleans still resolve to `true` and `DEFAULT_PRINT_PREFERENCES.printShowImage` is `false`
- [x] T4 (task 3, scenario: New user defaults to no image): the auth config declares `printShowImage` as a non-required boolean with default `false`, and setting it to `true` persists without changing any other print field (extend `auth-config.test.ts` and `auth-print-placement.integration.test.ts`)
- [x] T5 (task 5, scenario: User turns the image on and saves): `PreferencesSection` renders a "Recipe Image" toggle (off by default); turning it on and saving submits `printShowImage: true` and shows the success indicator
- [x] T6 (task 5, scenario: Save failure keeps the toggle state): when the save rejects, an error is shown and the Recipe Image toggle stays in the state the user left it
- [x] T7 (task 7, scenario: Screen rendering is unaffected): the screen header image (`recipe-detail-image`) renders above the title with `print:hidden` and its existing size classes, for any `printShowImage` value
- [x] T8 (task 7, scenario: Image row follows the title row): with `printShowImage: true` and an `imageUrl`, `recipe-print-image` is rendered with `hidden print:block` and the recipe `src`/`alt`
- [x] T9 (task 7, scenario: Image row follows the title row): `recipe-print-image` follows the title/source row and precedes the ingredients in DOM order
- [x] T10 (task 7, scenario: Default preference prints no image): with the default preferences or `printShowImage: false`, `recipe-print-image` is not in the DOM
- [x] T11 (task 7, scenario: Recipe without an image is unchanged): with `printShowImage: true` and no `imageUrl`, no `recipe-print-image` and no empty spacer is rendered
- [x] T12 (task 9, scenario: Preference on prints the image in cookbook print): `CookbookPrintPage` renders `recipe-print-image` for each recipe with an image when `printShowImage` is `true`, and none when it is `false` or default
- [x] T13 (task 11, scenario: Portrait image is cropped equally top and bottom): in print media with a tall portrait fixture, the image row height is between 6 cm and 7 cm (about 227 to 265 CSS px), `object-fit` is `cover`, `object-position` is `50% 50%`, and the row has `break-inside: avoid` (also covers "Row avoids page break" and "Global print image rule does not override the row")
- [x] T14 (task 11, scenario: Image does not overlap content): in print media the image's bounding box does not intersect the title, ingredients or instructions boxes, and its top is at or below the title row's bottom
- [x] T15 (task 11, scenario: Preference off omits the image in single-recipe print): with `printShowImage` off, no recipe image is visible in print media and no vertical space is reserved for it
- [x] T16 (task 11, scenario: Cookbook print uses the same layout): on the cookbook print page with the preference on, every recipe with an image shows the same fixed-height row below its title with no overlap
