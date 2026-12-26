# print-personal-recipe-notes Specification

## Purpose

Defines print-only rendering of a user's saved private recipe note as a "Personal Notes" section in `RecipeDetail`, gated by authentication and tier entitlement while reusing the single shared `privateRecipeNotes.get` query.

## Requirements

### Requirement: Personal note appears in print output when present and entitled

The system SHALL render the current user's saved private recipe note as a "Personal Notes" section in print output when the user is logged in, `canUsePrivateRecipeNotes(tier)` is true, and the saved note body is non-empty after trimming.

#### Scenario: Entitled user with a saved note sees it in print

- **Given** the user is logged in, their tier satisfies `canUsePrivateRecipeNotes`, and `privateRecipeNotes.get` returns a note with a non-empty `body`
- **When** the recipe detail page renders and the page is printed
- **Then** a "Personal Notes" section heading is visible in the print output
- **And** the note body text is visible below the heading, formatted with `whitespace-pre-wrap`

#### Scenario: Personal Notes section is hidden on screen

- **Given** the same entitled user and saved note as above
- **When** the recipe detail page renders on screen (not printed)
- **Then** the print-only "Personal Notes" section is not visible on screen

### Requirement: Personal Notes section omitted when not applicable

The system SHALL NOT render the "Personal Notes" section in print output when the user is anonymous, the user's tier does not satisfy `canUsePrivateRecipeNotes`, or no non-empty saved note exists for that user and recipe.

#### Scenario: Anonymous user sees no Personal Notes section

- **Given** the viewer is not logged in
- **When** the recipe detail page is printed
- **Then** no "Personal Notes" section appears anywhere in the print output

#### Scenario: Below-tier user sees no Personal Notes section

- **Given** the user is logged in but their tier does not satisfy `canUsePrivateRecipeNotes`
- **When** the recipe detail page is printed
- **Then** no "Personal Notes" section appears anywhere in the print output, regardless of whether a note exists in storage for that user

#### Scenario: Entitled user with no saved note sees no Personal Notes section

- **Given** the user is logged in, tier-entitled, and `privateRecipeNotes.get` returns `{ hasNote: false, note: null }`
- **When** the recipe detail page is printed
- **Then** no "Personal Notes" section appears in the print output

#### Scenario: Entitled user with a whitespace-only saved note sees no Personal Notes section

- **Given** the user is logged in, tier-entitled, and the saved note body is empty or whitespace-only after trimming
- **When** the recipe detail page is printed
- **Then** no "Personal Notes" section appears in the print output

### Requirement: Personal Notes section positioned immediately after Notes, independent of Notes

The system SHALL render the "Personal Notes" section immediately after the existing public `Notes` section within the shared `RecipeDetail` component's section order, and this positioning SHALL NOT depend on whether the `Notes` section itself rendered.

#### Scenario: Personal Notes follows Notes when both are present

- **Given** a recipe with non-empty public `notes` content and an entitled user with a non-empty saved personal note
- **When** the recipe detail page is printed
- **Then** the "Personal Notes" section appears immediately after the "Notes" section in the printed document order

#### Scenario: Personal Notes renders standalone when public Notes is absent

- **Given** a recipe with no public `notes` content and an entitled user with a non-empty saved personal note
- **When** the recipe detail page is printed
- **Then** the "Personal Notes" section appears in the print output even though the "Notes" section is absent

#### Scenario: Neither section renders when both are absent

- **Given** a recipe with no public `notes` content and either an anonymous viewer, a below-tier user, or an entitled user with no saved note
- **When** the recipe detail page is printed
- **Then** neither the "Notes" section nor the "Personal Notes" section appears in the print output

### Requirement: No duplicate network request for the private note query

The system SHALL fetch the current user's private recipe note at most once per recipe-detail page load, even though both the route and the on-screen `PrivateRecipeNotes` component consume the same underlying query.

#### Scenario: Single query key shared across consumers

- **Given** a logged-in, tier-entitled user viewing a recipe detail page
- **When** the page renders both the print-only "Personal Notes" section (via the route) and the on-screen `PrivateRecipeNotes` widget
- **Then** exactly one network request is made for `trpc.privateRecipeNotes.get` for that page load

### Requirement: Personal note print data source scoping

The system SHALL populate the print-only "Personal Notes" section exclusively from the current session's own `privateRecipeNotes.get` query result, without exposing any endpoint or data path that can return another user's note.

#### Scenario: Personal note data source is scoped to the caller's own session

- **Given** the print-only "Personal Notes" section in `RecipeDetail` receives its content exclusively via a prop computed from the current session's own `privateRecipeNotes.get` query result
- **When** the component renders for any recipe
- **Then** no server endpoint, query parameter, or data path can return another user's note content
