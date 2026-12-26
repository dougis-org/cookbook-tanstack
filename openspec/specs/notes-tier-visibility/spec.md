# notes-tier-visibility Specification

## Purpose

Define integration test coverage verifying that `privateRecipeNotes.get` immediately reflects tier changes made via `admin.users.setTier` without mutating stored `RecipeNote` documents.

## Requirements

### Requirement: Tier-change integration tests for `privateRecipeNotes.get`

The test suite SHALL prove that note-body visibility on `privateRecipeNotes.get` reflects the caller's current tier immediately after an `admin.users.setTier` call, without any mutation to the underlying `RecipeNote` document.

#### Scenario: Downgrade withholds note body on next request

- **Given** a Sous Chef user has created a private note via `privateRecipeNotes.upsert`
- **When** an admin calls `admin.users.setTier` to downgrade that user to `home-cook`, and the user's next `privateRecipeNotes.get` request is made with a session reflecting the persisted tier
- **Then** the response is `{ hasNote: true, note: null }` — note existence is signalled but body is withheld

#### Scenario: Re-upgrade restores original note body intact

- **Given** a Sous Chef user has been downgraded to `home-cook` (note body withheld per above scenario)
- **When** an admin calls `admin.users.setTier` to upgrade the user back to `sous-chef`, and the user's next `privateRecipeNotes.get` request is made with a session reflecting the persisted tier
- **Then** the response is `{ hasNote: true, note: { body: <original body>, updatedAt: <Date> } }` — the body is the exact string stored before the downgrade

#### Scenario: Upgrade from zero grants access with no note surfaced

- **Given** a `prep-cook` user who has never created a private note
- **When** an admin calls `admin.users.setTier` to upgrade the user to `executive-chef`, and the user's next `privateRecipeNotes.get` request is made with a session reflecting the persisted tier
- **Then** the response is `{ hasNote: false, note: null }` — access is granted but there is no note to return

#### Scenario: RecipeNote document is unchanged after downgrade and idempotent second downgrade

- **Given** a Sous Chef user has an existing `RecipeNote` document (body, `createdAt`, `updatedAt` captured as a snapshot)
- **When** an admin calls `admin.users.setTier` to downgrade to `home-cook`, then calls `admin.users.setTier` to `home-cook` again
- **Then** the RecipeNote document remains identical to the pre-change snapshot — no fields were added, removed, or mutated

### Requirement: Test isolation for notes tier-change integration tests

Each notes tier-change integration test SHALL clean up the database documents it creates so no test state persists into subsequent tests.

#### Scenario: Test isolation — each test cleans up its DB state

- **Given** any of the four tier-change scenarios runs
- **When** the test completes (pass or fail)
- **Then** scoped `afterEach` cleanup (`createCleanupTracker`) ensures no documents from that test persist into subsequent tests
