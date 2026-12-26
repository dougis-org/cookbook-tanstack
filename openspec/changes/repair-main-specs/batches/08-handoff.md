# Batch 08 Handoffs

Requirements from batch 08 capabilities that belong in a spec outside batch 08.

## cookbook-print-view

### Requirement: Missing page map entry does not crash print view

The system SHALL omit a recipe's `#N` position label without throwing an error if that recipe's ID is absent from the `buildPageMap()` result.

#### Scenario: No crash on missing page map entry

- **Given** a recipe list where one recipe ID is not in the `buildPageMap()` result
- **When** the print view renders
- **Then** no JavaScript error is thrown and all other `#N` labels render correctly

### Requirement: Batch user name lookup in cookbook print query

The system SHALL resolve owner and recipe-creator user names in `trpc.cookbooks.printById` via a single batched database query against the `user` collection.

#### Scenario: Single batched lookup for recipe authors

- **Given** a cookbook containing 50 recipes with multiple authors
- **When** `trpc.cookbooks.printById` is queried
- **Then** the database batch lookup for user names resolves in a single query and the complete API response resolves in under 150ms

### Requirement: Private cookbook print access control

The system SHALL return `null` from `trpc.cookbooks.printById` when an unauthenticated or unauthorized caller requests a private cookbook.

#### Scenario: Unauthorized caller receives null for private cookbook

- **Given** an unauthenticated visitor or unauthorized user
- **When** executing `trpc.cookbooks.printById` for a private cookbook
- **Then** the API returns a null response (which the UI handles as a NOT_FOUND state)
