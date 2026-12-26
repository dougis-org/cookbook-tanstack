# model-hidden-by-tier Specification

## Purpose

To be written (TOOLS-16 task 7).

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

The system SHALL include `hiddenByTier` in all `recipes.list`, `recipes.get`, `cookbooks.list`, and `cookbooks.get` responses so the UI can render greyed-out state.

#### Scenario: hiddenByTier in recipes.list response

- **Given** a recipe with `hiddenByTier: false`
- **When** `recipes.list` is called
- **Then** each recipe item in the response includes `hiddenByTier: false`

#### Scenario: hiddenByTier in cookbooks.list response

- **Given** a cookbook with `hiddenByTier: false`
- **When** `cookbooks.list` is called
- **Then** each cookbook item in the response includes `hiddenByTier: false`

### Requirement: Reliability

#### Scenario: Existing documents without the field behave correctly in count

- **Given** a legacy Recipe document with no `hiddenByTier` field
- **When** `countDocuments({ hiddenByTier: { $ne: true } })` is run
- **Then** the document is included in the count (absent field treated as not-true by `$ne`)
