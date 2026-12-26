# private-notes-nudge-branches Specification

## Purpose

Defines the rendering branches, query gating, loading state, and error handling for `PrivateRecipeNotes` across anonymous, below-tier, downgraded, and entitled users.

## Requirements

### Requirement: Branch — Anonymous visitor sees upgrade nudge

The system SHALL render `RecipeNotesUpgradeNudge` with `state="anonymous"` and make no tRPC API call when the viewer is not authenticated.

#### Scenario: Anonymous visitor views recipe detail page

- **Given** a user who is not logged in views any recipe detail page
- **When** the `PrivateRecipeNotes` component mounts
- **Then** `RecipeNotesUpgradeNudge` renders with `state="anonymous"` and the `privateRecipeNotes.get` query is not called

#### Scenario: Anonymous nudge contains login CTA

- **Given** `RecipeNotesUpgradeNudge` renders with `state="anonymous"`
- **When** the component is visible
- **Then** a link with label "Login" pointing to `/auth/login` is present in the DOM

### Requirement: Branch — Below-tier authenticated user with no existing note sees below-tier nudge

The system SHALL render `RecipeNotesUpgradeNudge` with `state="below-tier"` when the caller is authenticated, below Sous Chef tier, and has no existing note for the recipe.

#### Scenario: Below-tier user with no note views recipe detail page

- **Given** an authenticated user whose tier does not include `privateRecipeNotes`
- **And** the `privateRecipeNotes.get` endpoint returns `{ hasNote: false, note: null }`
- **When** the `PrivateRecipeNotes` component finishes loading
- **Then** `RecipeNotesUpgradeNudge` renders with `state="below-tier"` and no editor (no `<textarea>`) is present

### Requirement: Branch — Below-tier authenticated user with an existing note (downgrade path) sees hidden-by-downgrade nudge

The system SHALL render `RecipeNotesUpgradeNudge` with `state="hidden-by-downgrade"` when the caller is authenticated, below Sous Chef tier, and a note exists for the recipe (note body is withheld by server).

#### Scenario: Downgraded user with a saved note views recipe detail page

- **Given** an authenticated user who previously had Sous Chef tier, has a saved note, and has since downgraded
- **And** the `privateRecipeNotes.get` endpoint returns `{ hasNote: true, note: null }`
- **When** the `PrivateRecipeNotes` component finishes loading
- **Then** `RecipeNotesUpgradeNudge` renders with `state="hidden-by-downgrade"` and no note body text is visible in the DOM

#### Scenario: Note body is not displayed for below-tier caller with hasNote: true

- **Given** the above downgraded user scenario
- **When** the component renders
- **Then** no `<textarea>` is present and no note body content is rendered (only the nudge copy and upgrade CTA)

### Requirement: Branch — Entitled user sees inline editor

The system SHALL render the full `PrivateRecipeNotes` inline editor (with textarea) when the caller is authenticated and entitled to `privateRecipeNotes`.

#### Scenario: Entitled user with no existing note sees empty editor prompt

- **Given** an authenticated Sous Chef (or higher) user
- **And** `privateRecipeNotes.get` returns `{ hasNote: false, note: null }`
- **When** the component finishes loading
- **Then** an "Add a note" button is visible and no `RecipeNotesUpgradeNudge` is rendered

#### Scenario: Entitled user with an existing note sees note body

- **Given** an authenticated Sous Chef (or higher) user
- **And** `privateRecipeNotes.get` returns `{ hasNote: true, note: { body: "My note", updatedAt: <date> } }`
- **When** the component finishes loading
- **Then** the note body text "My note" is visible in the DOM and no `RecipeNotesUpgradeNudge` is rendered

### Requirement: Query enabled guard

The system SHALL enable the `privateRecipeNotes.get` query for all authenticated users (not only entitled users) so that below-tier callers can determine whether a note exists.

#### Scenario: Query fires for authenticated below-tier user

- **Given** an authenticated below-tier user
- **When** `PrivateRecipeNotes` mounts
- **Then** the `privateRecipeNotes.get` query is called with the correct `recipeId`

#### Scenario: Query does not fire for anonymous user

- **Given** a user who is not logged in
- **When** `PrivateRecipeNotes` mounts
- **Then** the `privateRecipeNotes.get` query is not called

### Requirement: Loading state for below-tier users

The system SHALL render nothing (not the skeleton) while the `hasNote` check is in flight for below-tier authenticated users.

#### Scenario: Below-tier user experiences blank space during hasNote fetch

- **Given** an authenticated below-tier user
- **And** the `privateRecipeNotes.get` query is still loading
- **When** `PrivateRecipeNotes` renders
- **Then** no skeleton element (`data-testid="private-notes-skeleton"`) is present and no nudge is rendered yet

### Requirement: Private notes nudge query efficiency

The system SHALL make at most one `privateRecipeNotes.get` network call per recipe view for an authenticated below-tier user, with no polling or duplicate calls.

#### Scenario: Below-tier path adds at most one network call per recipe view

- **Given** an authenticated below-tier user views a recipe detail page
- **When** `PrivateRecipeNotes` mounts
- **Then** exactly one call to `privateRecipeNotes.get` is made (no polling, no duplicate calls)

### Requirement: Private notes nudge error resilience

The system SHALL render nothing (`null`) without breaking the recipe detail page when the `privateRecipeNotes.get` query fails.

#### Scenario: Network error on hasNote check does not break the page

- **Given** any authenticated user (entitled or below-tier)
- **When** the `privateRecipeNotes.get` query returns an error
- **Then** the `PrivateRecipeNotes` component renders nothing (`null`) and no error UI is shown in the notes section
