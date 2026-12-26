# model-hidden-by-tier Specification

## Purpose

Defines the `hiddenByTier` boolean field on Recipe and Cookbook Mongoose models, its inclusion in recipe and cookbook tRPC read responses, and `$ne: true` handling for legacy documents lacking the field.

## Requirements

### Requirement: `hiddenByTier` field on Recipe and Cookbook models

The system SHALL persist a `hiddenByTier` boolean field (default `false`) on every Recipe and Cookbook document.

#### Scenario: New recipe has hiddenByTier false by default

- **Given** no explicit `hiddenByTier` value is provided on create
- **When** a new Recipe is saved
- **Then** `hiddenByTier` is `false` on the saved document

#### Scenario: New cookbook has hiddenByTier false by default

- **Given** no explicit `hiddenByTier` value is provided on create
- **When** a new Cookbook is saved
- **Then** `hiddenByTier` is `false` on the saved document

### Requirement: `hiddenByTier` included in list and get response payloads

The system SHALL include `hiddenByTier` as a boolean in `recipes.list`, `recipes.byId`, `cookbooks.list`, and `cookbooks.byId` responses, defaulting to `false` when unset on the document.

#### Scenario: hiddenByTier in recipes.list response

- **Given** a recipe with `hiddenByTier: false`
- **When** `recipes.list` is called
- **Then** each recipe item in the response includes `hiddenByTier: false`

#### Scenario: hiddenByTier in cookbooks.list response

- **Given** a cookbook with `hiddenByTier: false`
- **When** `cookbooks.list` is called
- **Then** each cookbook item in the response includes `hiddenByTier: false`

### Requirement: Legacy documents without hiddenByTier treated as not hidden

The system SHALL query non-hidden documents using `hiddenByTier: { $ne: true }` so legacy documents lacking the field are included in visibility and content counts.

#### Scenario: Existing documents without the field behave correctly in count

- **Given** a legacy Recipe document with no `hiddenByTier` field
- **When** `countDocuments({ hiddenByTier: { $ne: true } })` is run
- **Then** the document is included in the count (absent field treated as not-true by `$ne`)
