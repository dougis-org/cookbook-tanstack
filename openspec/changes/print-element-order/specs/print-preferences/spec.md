## ADDED Requirements

### Requirement: Per-user print element order

The system SHALL store, per user, a single global order of the five configurable print elements (Category, Difficulty, Servings, Prep time, Cook time) in the field `printElementOrder`. The default order, used when no value is stored, is Prep time, Cook time, Servings, Difficulty, Category.

#### Scenario: New or existing user without a stored order

- **GIVEN** a user whose record has no `printElementOrder`
- **WHEN** print preferences are resolved
- **THEN** the order resolves to Prep time, Cook time, Servings, Difficulty, Category
- **AND** no data migration or backfill is required

#### Scenario: Stored order is honored

- **GIVEN** a user whose stored order is Category, Servings, Prep time, Cook time, Difficulty
- **WHEN** print preferences are resolved
- **THEN** the order resolves exactly to Category, Servings, Prep time, Cook time, Difficulty

#### Scenario: Order is independent of placement

- **GIVEN** a user with Servings placed in `none` and an order that lists Servings first
- **WHEN** print preferences are resolved
- **THEN** Servings keeps its first position in the order
- **AND** its placement still resolves to `none`

### Requirement: Default-safe resolution of element order

The system SHALL always resolve a complete order containing each of the five elements exactly once. Unknown or duplicate entries SHALL be dropped, missing elements SHALL be appended in default order, and a missing, non-string or unparseable value SHALL resolve to the default order. Resolution SHALL NOT throw.

#### Scenario: Unknown and duplicate entries are dropped

- **GIVEN** a stored order containing an unknown entry and a repeated element
- **WHEN** print preferences are resolved
- **THEN** the unknown entry is ignored and only the first occurrence of the repeated element is kept
- **AND** every element still appears exactly once

#### Scenario: Missing elements are appended in default order

- **GIVEN** a stored order that lists only Servings and Category
- **WHEN** print preferences are resolved
- **THEN** the order is Servings, Category, Prep time, Cook time, Difficulty

#### Scenario: Garbage value or anonymous session

- **GIVEN** a stored order that is not a string, or a missing or anonymous session
- **WHEN** print preferences are resolved
- **THEN** the order resolves to the default order without error

### Requirement: Server-side element order validation

The system SHALL reject, before persistence, any update that sets `printElementOrder` to a value that is not a comma-separated list containing each of the five element keys exactly once, and SHALL leave the stored order unchanged when it rejects.

#### Scenario: Valid order accepted

- **GIVEN** an authenticated user
- **WHEN** an update sets `printElementOrder` to a permutation of the five element keys
- **THEN** the update succeeds and the order is stored

#### Scenario: Malformed order rejected

- **GIVEN** an authenticated user with a stored order
- **WHEN** an update sets `printElementOrder` to a list with an unknown key, a duplicate, a missing key, or a non-string value
- **THEN** the update is rejected with an error
- **AND** the stored order is unchanged

### Requirement: Print element order settings UI

The system SHALL present, in the Print Preferences block of the account settings screen, a vertically sortable list of all five elements, each row showing a drag handle, the element name and its Header / Footer / None control. Elements placed in `none` SHALL remain in the list and be reorderable. The new order SHALL be saved with the existing Save action.

#### Scenario: All elements listed in the current order

- **GIVEN** a logged-in user with a stored order and Difficulty placed in `none`
- **WHEN** they open `/account`
- **THEN** all five elements are listed in the stored order
- **AND** Difficulty is listed, with None selected

#### Scenario: Reorder by pointer or touch

- **GIVEN** the sortable list is shown
- **WHEN** the user drags the Servings handle above the Category row with a mouse or touch
- **THEN** Servings is listed above Category

#### Scenario: Reorder by keyboard

- **GIVEN** focus on an element's drag handle
- **WHEN** the user picks it up with Space or Enter, moves it with the arrow keys, and drops it
- **THEN** the element is listed at its new position
- **AND** the handle has an accessible name identifying the element being moved

#### Scenario: Element placed in none can be moved

- **GIVEN** an element with None selected
- **WHEN** the user drags it to a new position
- **THEN** it moves, and its None placement is unchanged

#### Scenario: Saving persists the order

- **GIVEN** a user who has reordered the list
- **WHEN** they click Save Changes
- **THEN** the update request includes the new `printElementOrder` together with the placement values
- **AND** the success message is shown

#### Scenario: Save failure keeps the user's order

- **GIVEN** a user who has reordered the list
- **WHEN** the save request fails
- **THEN** an error message is shown
- **AND** the list remains in the order the user left it
