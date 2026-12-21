## Purpose

Defines how a recipe's image appears in print output: hidden by default, and when the user opts in, shown in its own fixed-height row directly below the title without overlapping recipe content.

## Requirements

### Requirement: Recipe image hidden in print by default

The system SHALL NOT render a recipe's image in print output unless the user's `printShowImage` preference is `true`, in both the single-recipe print view and the cookbook print view.

#### Scenario: Default preference prints no image

- **Given** a viewer whose `printShowImage` is unset or `false` and a recipe with an image
- **When** the recipe is rendered in print media
- **Then** no recipe image is visible and the image occupies no vertical space

#### Scenario: Anonymous viewer prints no image

- **Given** a logged-out viewer and a recipe with an image
- **When** the recipe is rendered in print media
- **Then** no recipe image is visible

#### Scenario: Recipe without an image is unchanged

- **Given** a user with `printShowImage` set to `true` and a recipe with no image
- **When** the recipe is rendered in print media
- **Then** no image row or empty gap is rendered and the layout matches the pre-change layout

### Requirement: Opt-in image prints in its own row below the title

The system SHALL, when `printShowImage` is `true` and the recipe has an image, print the image as a full-width row directly after the title and source row and before the remaining recipe content.

#### Scenario: Image row follows the title row

- **Given** a user with `printShowImage` set to `true` and a recipe with an image
- **When** the recipe is rendered in print media
- **Then** the image row appears after the title/source row and before the ingredients
- **And** the image's top edge is at or below the title row's bottom edge

#### Scenario: Image does not overlap content

- **Given** a user with `printShowImage` set to `true` and a recipe with a tall portrait image
- **When** the recipe is rendered in print media
- **Then** the image's bounding box does not intersect the title, ingredients or instructions bounding boxes

#### Scenario: Cookbook print uses the same layout

- **Given** a user with `printShowImage` set to `true` and a cookbook containing recipes with images
- **When** the cookbook print page is rendered in print media
- **Then** each recipe's image appears in its own row below that recipe's title, with the same fixed height

### Requirement: Printed image has a fixed height and center crop

The system SHALL print the recipe image at a fixed height between 6 cm and 7 cm, full width of the recipe column, scaled with `object-fit: cover` and centered so the crop is equal on opposite edges.

#### Scenario: Portrait image is cropped equally top and bottom

- **Given** a user with `printShowImage` set to `true` and a portrait image taller than the print row
- **When** the recipe is rendered in print media
- **Then** the image row height is between 6 cm and 7 cm
- **And** the image's computed `object-fit` is `cover` and `object-position` is `50% 50%`

#### Scenario: Global print image rule does not override the row

- **Given** the global print rule `img { height: auto !important; object-fit: contain !important }`
- **When** the recipe image row is rendered in print media
- **Then** the image fills the fixed-height row and does not render at its natural height

### Requirement: Printed image is not split across pages

The system SHALL keep the printed recipe image row on a single page.

#### Scenario: Row avoids page break

- **Given** a user with `printShowImage` set to `true`
- **When** the recipe is rendered in print media
- **Then** the image row has `break-inside: avoid`

### Requirement: Screen image layout is unchanged

The system SHALL continue to display the recipe image above the title on screen exactly as before, regardless of `printShowImage`.

#### Scenario: Screen rendering is unaffected

- **Given** a recipe with an image and any `printShowImage` value
- **When** the recipe is rendered in screen media
- **Then** the header image is visible above the title at its existing size
- **And** the print-only image row is not visible

## Traceability

- Change: print-recipe-image (#790) — [`design.md`](../../changes/archive/2026-12-20-print-recipe-image/design.md), [`tasks.md`](../../changes/archive/2026-12-20-print-recipe-image/tasks.md)
