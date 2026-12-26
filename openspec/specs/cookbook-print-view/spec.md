# cookbook-print-view Specification

## Purpose

Provides a combined print view for a cookbook that renders a Table of Contents,
all recipe content pages, and an alphabetical index in a single printable
document. The layout is optimized for physical printing with appropriate page
breaks between sections.

## Requirements

### Requirement: Print layout begins with a Table of Contents

The system SHALL render a Table of Contents section as the first content block,
listing all recipes in their display-ordered sequence with `#N` position
references, using the same two-column print layout and chapter grouping as the
standalone TOC page.

#### Scenario: TOC renders all recipes in order

- **WHEN** the print route loads for a cookbook with recipes
- **THEN** the TOC lists each recipe by name with its 1-based `#N` position reference in cookbook display order

#### Scenario: TOC section forces a page break before recipes

- **WHEN** the document is printed
- **THEN** the TOC section is followed by a page break so the first recipe begins on a new page

#### Scenario: TOC renders in 2 columns when printed

- **WHEN** the print route is printed for a cookbook with any number of recipes
- **THEN** the TOC recipe list is rendered in 2 columns

#### Scenario: TOC groups recipes by chapter when chapters exist

- **WHEN** the print route loads for a cookbook with chapters
- **THEN** the TOC groups recipes under their chapter headings, in chapter
  order, with global sequential numbering across all chapters

#### Scenario: Chapter headings stay with their recipes when printed

- **WHEN** the document is printed and a column break would leave a chapter
  heading without any recipes below it in the same column
- **THEN** the chapter heading flows to the next column with its recipes

#### Scenario: Recipe entries do not split across column breaks when printed

- **WHEN** the document is printed and a column break falls within a recipe entry in the TOC
- **THEN** the entire recipe entry (number, name, time) moves to the next column rather than splitting

#### Scenario: TOC recipe entries link to individual recipe pages

- **WHEN** a user views the print route in a browser
- **THEN** each TOC entry is a link to the corresponding recipe page at `/recipes/$recipeId`

### Requirement: Print route renders an alphabetical recipe index after all recipe content

The system SHALL render a `CookbookAlphaIndex` section as the final content
block in the print view, after all recipe content sections. The index SHALL use
the same display-ordered recipe list as the TOC so that page numbers are
consistent across both print artifacts. The index section SHALL always begin on
a new print page.

#### Scenario: Index appears at the end of the print document

- **WHEN** the print route loads for a cookbook with recipes
- **THEN** the alphabetical index is rendered after all recipe content blocks

#### Scenario: Index starts on a new print page

- **WHEN** the document is printed for a cookbook with recipes
- **THEN** the alphabetical index section begins on a new page, never sharing a page with the last recipe content section

#### Scenario: Index position references match the TOC

- **WHEN** the print route is rendered for a cookbook
- **THEN** a given recipe's `#N` position reference in the alphabetical index
  is identical to its position reference in the TOC section of the same
  document

#### Scenario: Empty cookbook shows no index section

- **WHEN** the print route loads for a cookbook with no recipes
- **THEN** no alphabetical index section is rendered

### Requirement: Print route accepts displayonly query parameter

The print route SHALL accept a `?displayonly=1` query parameter that suppresses
automatic print dialog invocation, allowing the route to be loaded for display
or preview purposes without triggering the browser print dialog.

#### Scenario: Route loads normally with displayonly param

- **WHEN** a user navigates to `/cookbooks/:cookbookId/print?displayonly=1`
- **THEN** the full print view renders (TOC, recipes, chrome) identically to the non-suppressed route
- **AND** the browser print dialog is not triggered

### Requirement: Print route renders recipe position labels

The system SHALL render a `#N` cookbook position label for each printed recipe as trailing content inside that recipe's own print flow via `RecipeDetail`'s `printFooter` slot, rather than as a sibling element outside the card. The label SHALL use the same display-ordered page map as the alphabetical index so cross-references remain consistent across chaptered and unchaptered cookbooks.

#### Scenario: Each recipe section shows a `#N` label inside its own content flow

- **WHEN** the print route loads for a cookbook with recipes
- **THEN** the `#N` position label for that recipe is a descendant of the
  recipe's own content container (rendered via `RecipeDetail`'s `printFooter`
  prop), not a sibling element positioned after `RecipeDetail`

#### Scenario: Recipe section labels match TOC and index references

- **WHEN** the print route is rendered for a chaptered or unchaptered cookbook
- **THEN** a recipe's `#N` label inside its content flow matches the same
  recipe's reference in the TOC and alphabetical index

#### Scenario: Recipe section label is visible in displayonly mode

- **WHEN** a user opens `/cookbooks/:cookbookId/print?displayonly=1`
- **THEN** the `#N` recipe section labels are visible on screen in muted
  gray, inside each recipe's content flow, without triggering the browser
  print dialog

### Requirement: Print route is accessible at a stable URL

The system SHALL provide a dedicated route at `/cookbooks/$cookbookId/print` that renders a print-optimised layout for the cookbook.

#### Scenario: Navigating to the print route

- **WHEN** a user navigates to `/cookbooks/$cookbookId/print` for a public cookbook
- **THEN** the page renders a full-page print layout (no site header, no navigation shell)

#### Scenario: Print route not found for unknown cookbook

- **WHEN** a user navigates to `/cookbooks/nonexistent-id/print`
- **THEN** the page displays a "Cookbook not found" message

### Requirement: Unauthenticated users can access public cookbook print routes

The system SHALL allow unauthenticated users to view the print route for any public cookbook, consistent with `cookbook-auth-gating`.

#### Scenario: Unauthenticated access to public cookbook print

- **WHEN** an unauthenticated user navigates to the print route for a public cookbook
- **THEN** the print layout renders successfully without redirecting to login

#### Scenario: Unauthenticated access to private cookbook print

- **WHEN** an unauthenticated user navigates to the print route for a private cookbook
- **THEN** the page displays a "Cookbook not found" message (same as unknown cookbook)

### Requirement: Each recipe renders as full content on its own page

The system SHALL render each recipe with its complete content — name, meta (prep time, cook time, servings, difficulty), ingredients, instructions, notes, nutrition (if present), classification, and taxonomy tags — with a page break before each recipe.

#### Scenario: Full recipe content rendered

- **WHEN** the print route renders a recipe
- **THEN** the recipe section shows: name, meta grid (prepTime, cookTime, servings, difficulty), ingredients list, instructions list, notes (if present), and nutrition panel (if present)

#### Scenario: Page break before each recipe

- **WHEN** the document is printed
- **THEN** each recipe section begins on a new page (page-break-before: always)

#### Scenario: No trailing page break after last recipe

- **WHEN** the document is printed
- **THEN** the last recipe does not generate an empty trailing page (the page-break-before on the last recipe does not produce a blank final page)

#### Scenario: Recipe image is not rendered

- **WHEN** the print route renders a recipe that has an imageUrl
- **THEN** no image is shown (images are excluded from the print view)

### Requirement: Screen-only chrome is hidden when printing

The system SHALL show a back link and print button on screen but hide them from the printed output.

#### Scenario: Print button visible on screen

- **WHEN** a user views the print route in a browser
- **THEN** a "Print" button is visible that triggers `window.print()`

#### Scenario: Navigation chrome hidden in print output

- **WHEN** the document is printed
- **THEN** the back link, print button, and breadcrumb navigation are not present in the printed output

### Requirement: Cookbook detail Print button navigates to print route

The system SHALL replace the existing `window.print()` Print button on the cookbook detail page with a navigation link to the print route.

#### Scenario: Print button navigates to print route

- **WHEN** a user clicks the "Print" button on the cookbook detail page (`/cookbooks/$cookbookId`)
- **THEN** the browser navigates to `/cookbooks/$cookbookId/print`

### Requirement: Data is fetched via a single tRPC call

The system SHALL fetch cookbook metadata and all full recipe documents (including ingredients, instructions, nutrition, taxonomy, source) in a single tRPC call (`cookbooks.printById`).

#### Scenario: Full recipe data available on print route

- **WHEN** the print route loads
- **THEN** all recipes display their ingredients and instructions (not just summary fields like name and prep time)

### Requirement: Reliability of cookbook print page breaks

Each `.cookbook-recipe-section` SHALL preserve page-break-before behavior so that every recipe, including its internal `#N` position label, renders on its own printed page.

#### Scenario: Page-break behavior unaffected

- **Given** a cookbook print document with multiple recipes
- **When** the document is printed
- **Then** `.cookbook-recipe-section` page-break-before behavior is unchanged, and each recipe (including its now-internal `#N` label) still renders on its own page

### Requirement: Missing page map entry does not crash print view

The system SHALL omit a recipe's `#N` position label without throwing an error if that recipe's ID is absent from the `buildPageMap()` result.

#### Scenario: No crash on missing page map entry

- **Given** a recipe list where one recipe ID is not in the `buildPageMap()` result
- **When** the print view renders
- **Then** no JavaScript error is thrown and all other `#N` labels render correctly

### Requirement: Batch user name lookup in cookbook print query

The system SHALL resolve owner and recipe-creator user names in `trpc.cookbooks.printById` via a single batched database query against the `user` collection.

#### Scenario: Single batched lookup for recipe authors

- **Given** a cookbook containing 50 recipes with multiple authors
- **When** `trpc.cookbooks.printById` is queried
- **Then** the database batch lookup for user names resolves in a single query and the complete API response resolves in under 150ms

### Requirement: Private cookbook print access control

The system SHALL return `null` from `trpc.cookbooks.printById` when an unauthenticated or unauthorized caller requests a private cookbook.

#### Scenario: Unauthorized caller receives null for private cookbook

- **Given** an unauthenticated visitor or unauthorized user
- **When** executing `trpc.cookbooks.printById` for a private cookbook
- **Then** the API returns a null response (which the UI handles as a NOT_FOUND state)
