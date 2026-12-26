# visibility-filter-hidden-by-tier-tests Specification

## Purpose

Define the `visibilityFilter` exclusion of `hiddenByTier: true` documents for all callers (including owners) in `src/server/trpc/routers/_helpers.ts` and its validation against real MongoDB documents.

## Requirements

### Requirement: visibilityFilter excludes hiddenByTier documents for all users including owners

The system SHALL exclude documents with `hiddenByTier: true` from all visibility-gated queries for every caller context — anonymous and authenticated — even when the authenticated caller is the document owner.

#### Scenario: Owner with one visible and one hidden cookbook — list returns only the visible one

- **Given** a user "owner" exists with a visible cookbook `C1` (`isPublic: true`, `hiddenByTier: false`) and a hidden cookbook `C2` (`isPublic: true`, `hiddenByTier: true`) both owned by "owner"
- **When** "owner" calls `cookbooks.list()`
- **Then** the response contains exactly 1 cookbook with `id === C1.id`; C2 is absent

#### Scenario: Owner with a hidden cookbook — byId returns null

- **Given** a user "owner" exists with a hidden cookbook `C1` (`isPublic: true`, `hiddenByTier: true`) owned by "owner"
- **When** "owner" calls `cookbooks.byId({ id: C1.id })`
- **Then** the response is `null`

#### Scenario: Owner with one visible and one hidden recipe — list returns only the visible one

- **Given** a user "owner" exists with a visible recipe `R1` (`isPublic: true`, `hiddenByTier: false`) and a hidden recipe `R2` (`isPublic: true`, `hiddenByTier: true`) both owned by "owner"
- **When** "owner" calls `recipes.list({ userId: owner.id })`
- **Then** the response contains exactly 1 recipe item with `id === R1.id`; R2 is absent

#### Scenario: Owner with a hidden recipe — byId returns null

- **Given** a user "owner" exists with a hidden recipe `R1` (`isPublic: true`, `hiddenByTier: true`) owned by "owner"
- **When** "owner" calls `recipes.byId({ id: R1.id })`
- **Then** the response is `null`

#### Scenario: Anonymous user cannot see hidden documents

- **Given** a user "owner" exists with only a hidden cookbook `C1` (`isPublic: true`, `hiddenByTier: true`) owned by "owner"
- **When** an anonymous caller calls `cookbooks.list()`
- **Then** the response contains 0 cookbooks

### Requirement: visibilityFilter behavior validated with real MongoDB documents

The `visibilityFilter` function SHALL be validated through end-to-end query execution with real MongoDB documents, not only through filter-structure assertion.

#### Scenario: visibilityFilter with cookbooks — owner sees only non-hidden documents

- **Given** a user "owner" exists with 2 cookbooks: one visible (`hiddenByTier: false`) and one hidden (`hiddenByTier: true`)
- **When** the `visibilityFilter({ id: owner.id })` is applied via a `Cookbook.find()` query and executed against the database
- **Then** the query returns exactly 1 document (the visible one)

#### Scenario: visibilityFilter with recipes — owner sees only non-hidden documents

- **Given** a user "owner" exists with 2 recipes: one visible (`hiddenByTier: false`) and one hidden (`hiddenByTier: true`)
- **When** the `visibilityFilter({ id: owner.id })` is applied via a `Recipe.find()` query and executed against the database
- **Then** the query returns exactly 1 document (the visible one)
