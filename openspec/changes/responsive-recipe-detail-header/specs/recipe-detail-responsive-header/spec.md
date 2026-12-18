## Purpose

Defines how the recipe detail header lays out the title and action buttons across screen sizes, so the title stays readable and no action is clipped on mobile.

## ADDED Requirements

### Requirement: Header stacks below 1024px

The recipe detail header SHALL render the title/source block and the actions (Share, Print, Edit Recipe) in two stacked rows below the `lg` breakpoint (1024px), and side by side at 1024px and above.

#### Scenario: Narrow viewport stacks

- **Given** a recipe detail page viewed below 1024px
- **When** the page renders
- **Then** the header row uses a column layout, and the actions appear below the title and source

#### Scenario: Wide viewport side by side

- **Given** a recipe detail page viewed at 1024px or wider
- **When** the page renders
- **Then** the header row uses a row layout with the actions right-aligned next to the title

### Requirement: Reduced padding below 1024px

The recipe detail content container SHALL use reduced padding (`p-4`) below 1024px and the existing padding (`p-8`) at 1024px and above.

#### Scenario: Padding changes with layout

- **Given** a recipe detail page
- **When** the viewport crosses 1024px
- **Then** the content padding switches between `p-4` and `p-8` at the same breakpoint as the header layout

### Requirement: Actions wrap on very narrow screens

The actions row SHALL wrap onto additional lines when its buttons do not fit the available width, so no button is clipped.

#### Scenario: 320px viewport

- **Given** an owner viewing a recipe at a 320px viewport
- **When** the page renders
- **Then** Share, Print and Edit Recipe are all fully visible, wrapping to a second line if needed

### Requirement: Print output unchanged

The responsive header changes SHALL NOT alter the printed recipe layout; the actions remain hidden in print.

#### Scenario: Print hides actions

- **Given** a recipe detail page
- **When** it is printed
- **Then** the actions wrapper is hidden, and the title/source print layout is unchanged
