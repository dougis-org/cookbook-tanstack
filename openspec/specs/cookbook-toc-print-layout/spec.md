# cookbook-toc-print-layout Specification

## Purpose

Defines the shared `CookbookTocList` and `CookbookStandalonePage` layout used by both the standalone Table of Contents (`/cookbooks/$id/toc`) and full cookbook print (`/cookbooks/$id/print`) routes, including responsive and print column rules, break handling, print credits footer, and print-token background styling.

## Requirements

### Requirement: TOC layout is implemented by a shared component used by both the standalone TOC and the full-print routes

The system SHALL implement the TOC recipe list in a single shared `CookbookTocList` component used by both `/cookbooks/$id/toc` and `/cookbooks/$id/print` so both routes produce identical printed TOC output. `CookbookTocList` SHALL render in two columns at the `sm` breakpoint (≥ 640px) and above, in a single column below `sm`, and always in two columns when printed.

#### Scenario: Standalone TOC and full-print TOC are visually identical when printed

- **WHEN** the standalone TOC page and the full-print page are both printed for the same cookbook
- **THEN** the TOC sections are visually identical: same column layout, same chapter grouping, same ordering, and same entry format

#### Scenario: CookbookTocList is the sole location for TOC print CSS

- **WHEN** a developer inspects the TOC print styling
- **THEN** the 2-column, break-inside-avoid, and chapter-break-after-avoid classes exist only in `CookbookTocList` (not duplicated in route files)

#### Scenario: TOC renders in 2 columns on screens at sm breakpoint and above

- **WHEN** a user views the TOC page in a browser on a screen ≥ 640px wide
- **THEN** the recipe list is rendered in two columns

#### Scenario: TOC renders in 1 column on mobile screens

- **WHEN** a user views the TOC page on a screen narrower than 640px
- **THEN** the recipe list is rendered in a single column

### Requirement: Prep and cook time is hidden in print TOC

The system SHALL hide the prep/cook time span (`RecipeTimeSpan`) in the printed TOC so that print output omits screen-only time metadata.

#### Scenario: Time is visible on screen

- **WHEN** a user views the TOC page in a browser
- **THEN** prep and cook time (e.g. `15m prep, 30m cook`) is visible on each recipe entry that has time data

#### Scenario: Time is hidden in print

- **WHEN** the TOC page is printed or shown in print preview
- **THEN** prep and cook time is not visible on any recipe entry

### Requirement: Cookbook Print Credits Footer

The system SHALL display the cookbook creator and collaborator list on the printed Table of Contents.

#### Scenario: Render owner and collaborator names for authorized users

- **WHEN** the print page loads for an authenticated user who is the owner or active collaborator of a collaborative cookbook
- **THEN** the Table of Contents print footer displays "Created by: [Owner Name]" and "Collaborators: [Collab 1], [Collab 2]"

#### Scenario: Hide collaborator list for anonymous public viewers

- **WHEN** the print page loads for an unauthenticated anonymous visitor on a public collaborative cookbook
- **THEN** the Table of Contents print footer displays "Created by: [Owner Name]" but the collaborators list is completely hidden

### Requirement: Standalone page background matches the print token family

The shared `CookbookStandalonePage` wrapper (used by `/cookbooks/$id/toc` and `/cookbooks/$id/print`) SHALL render its on-screen background with the always-light `--theme-print-bg` token regardless of the active site theme, available at first paint. The `toc` and `print` route components SHALL NOT be split into separate lazy bundle chunks outside the `#app-shell` stylesheet-readiness gate in `src/routes/__root.tsx`.

#### Scenario: TOC/print page background is light in the dark theme

- **WHEN** a user with the "Dark (blues)" theme active (`html.dark`) views `/cookbooks/$id/toc` or `/cookbooks/$id/print` (including with `?displayonly=1`)
- **THEN** the page container background renders as the fixed light `--theme-print-bg` value, not the theme's dark `--theme-bg` value, and recipe names, the cookbook title, and footer text remain visible against that background

#### Scenario: Background renders correctly on every load, not just after a settling delay

- **WHEN** a user navigates directly to `/cookbooks/$id/toc` or `/cookbooks/$id/print` with any of the four supported themes active and the page's title heading becomes visible
- **THEN** the nearest ancestor with a non-transparent background already resolves to the fixed light `--theme-print-bg` value — not a transiently transparent background that would otherwise expose the inherited site-theme background color from `<body>`

#### Scenario: TOC/print route components are not emitted as a separate lazy bundle chunk

- **WHEN** the build output's chunk/asset manifest is inspected for a production build of the application
- **THEN** there is no separate JS or CSS chunk containing `CookbookStandaloneLayout`'s exports that is excluded from the boot-loader's stylesheet-readiness gate — the toc and print routes' component code loads as part of the main application bundle

#### Scenario: TOC/print page background is light in every supported theme

- **WHEN** a user with any of the four supported themes active (`dark`, `dark-greens`, `light-cool`, `light-warm`) views `/cookbooks/$id/toc` or `/cookbooks/$id/print`
- **THEN** the page container background renders identically as the fixed light `--theme-print-bg` value in all four cases

#### Scenario: Actual print output is unaffected

- **WHEN** a user on `/cookbooks/$id/print` triggers the browser print dialog
- **THEN** the printed page background remains white, as already enforced by the existing `@media print` rule in `src/styles/print.css`, unchanged by this requirement

### Requirement: Recipe entries do not split across column breaks when printed

The system SHALL prevent individual recipe entries from splitting across a column or page break when printed.

#### Scenario: Recipe entry is not split

- **WHEN** the TOC page is printed and a column break falls within a recipe entry
- **THEN** the entire recipe entry moves to the next column rather than splitting

### Requirement: Chapter headings do not orphan when printed

The system SHALL prevent a chapter heading from appearing alone at the bottom of a column with no recipes below it.

#### Scenario: Chapter heading stays with its recipes

- **WHEN** the TOC page is printed and a column break would leave a chapter heading without any recipes below it in the same column
- **THEN** the chapter heading flows to the next column with its recipes

### Requirement: Print container is wider than screen container

The system SHALL use a wider maximum width for the TOC page container when printing, to provide adequate space for 2 columns.

#### Scenario: Container widens for print

- **WHEN** the TOC page is printed
- **THEN** the content container renders at up to `max-w-4xl` width

#### Scenario: Screen container width is unchanged

- **WHEN** the TOC page is viewed in a browser (not printed)
- **THEN** the content container renders at `max-w-2xl` width

### Requirement: Recipe titles wrap within their column when printed

The system SHALL allow recipe titles that exceed the column width to wrap to the next line rather than being truncated.

#### Scenario: Long recipe title wraps

- **WHEN** the TOC page is printed and a recipe title is longer than the column width
- **THEN** the title wraps to the next line and the full title is visible

### Requirement: Reliability of TOC and print background contrast E2E

The `src/e2e/cookbooks-print-theme-contrast.spec.ts` suite SHALL pass across all supported themes and route variants without relying on Playwright retries.

#### Scenario: e2e background-contrast spec passes without relying on retries

- **Given** `src/e2e/cookbooks-print-theme-contrast.spec.ts`'s full parametrized suite (4 themes × 3 route variants)
- **When** it is run repeatedly in CI or locally
- **Then** it passes without needing Playwright's automatic retry mechanism to reach a green result
