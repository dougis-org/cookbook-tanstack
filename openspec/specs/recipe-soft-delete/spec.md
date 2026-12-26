# recipe-soft-delete Specification

## Purpose

Defines recipe deletion as a flag on the stored document, and how deleted recipes are kept out of recipe and cookbook reads and updates.

## Requirements

### Requirement: Recipe delete sets deleted flag

The system SHALL soft-delete a recipe by setting `deleted: true` on the document rather than removing it from the collection. The document MUST remain in the `recipes` collection after a delete operation.

#### Scenario: Recipe document retained after delete

- **WHEN** the `recipes.delete` mutation is called for a recipe
- **THEN** the recipe document still exists in the `recipes` collection with `deleted: true`

#### Scenario: Deleted recipe absent from list results

- **WHEN** the `recipes.list` query is called
- **THEN** recipes with `deleted: true` are NOT included in the results

#### Scenario: Deleted recipe absent from byId

- **WHEN** `recipes.byId` is called with the ID of a soft-deleted recipe
- **THEN** the query returns `null` (recipe not found)

#### Scenario: Deleted recipe absent from cookbook recipe list

- **WHEN** a cookbook that still references a soft-deleted recipe is fetched
- **THEN** the recipe's data is NOT returned
- **AND** the cookbook's owner and collaborators receive an `unavailable` entry in its place, while other viewers receive no entry

### Requirement: Soft-delete filter is automatic and schema-level

The system SHALL inject `{ deleted: { $ne: true } }` into all `find`, `findOne`, `findOneAndUpdate` and `countDocuments` queries and all aggregations on the Recipe model via Mongoose middleware. Application code MUST NOT need to add this filter manually.

#### Scenario: Middleware filters without application changes

- **WHEN** any of these Recipe queries runs (list, byId, ownership check, edit)
- **THEN** soft-deleted recipes are excluded without any explicit filter in the calling code

### Requirement: Backward compatibility with existing documents

The soft-delete filter MUST use `{ deleted: { $ne: true } }` so that existing recipe documents without the `deleted` field continue to appear in all queries without a backfill migration.

#### Scenario: Existing document without deleted field is visible

- **WHEN** a recipe document exists that has no `deleted` field
- **THEN** it is returned normally by `recipes.list`, `recipes.byId` and all other queries

### Requirement: Soft-deleted recipe cannot be edited

The system SHALL reject a `recipes.update` mutation for a soft-deleted recipe.

#### Scenario: Edit on soft-deleted recipe returns not found

- **WHEN** `recipes.update` is called with the ID of a soft-deleted recipe
- **THEN** the ownership check finds no document and the mutation is rejected with a not-found error
