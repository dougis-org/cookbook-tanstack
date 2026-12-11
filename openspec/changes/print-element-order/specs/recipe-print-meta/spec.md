## ADDED Requirements

### Requirement: Print elements follow the user's element order

The system SHALL render the elements placed in the header, and the elements placed in the footer, in the order given by the user's print element order, for both single-recipe and cookbook printing. The order SHALL affect only printed elements; elements placed in `none` are not rendered regardless of their position.

#### Scenario: Header follows user order

- **GIVEN** Prep time, Servings and Difficulty placed in `header` and an order of Difficulty, Servings, Prep time
- **WHEN** the recipe is printed
- **THEN** the header line reads Difficulty, Servings, Prep time, separated by ` · `

#### Scenario: Default order is unchanged

- **GIVEN** a user with no stored order and Prep time, Cook time and Servings placed in `header`
- **WHEN** the recipe is printed
- **THEN** the header line reads Prep, Cook, Servings, exactly as before this change

#### Scenario: Order applies per zone

- **GIVEN** an order of Servings, Category, Prep time, with Servings in `header` and Category and Prep time in `footer`
- **WHEN** the recipe is printed
- **THEN** the header contains Servings
- **AND** the footer columns are Category, then Prep time

#### Scenario: Elements placed in none do not print

- **GIVEN** Cook time placed in `none` and listed first in the order
- **WHEN** the recipe is printed
- **THEN** Cook time appears in neither the header nor the footer
- **AND** the remaining elements keep their relative order

#### Scenario: Cookbook print uses the same order

- **GIVEN** a user with a custom order and elements placed in `header` and `footer`
- **WHEN** a cookbook is printed
- **THEN** each recipe's header and footer follow that order

### Requirement: Footer alignment follows element order

The system SHALL assign footer alignment by position as before, so reordering footer elements changes which side each prints on.

#### Scenario: Reversing the order swaps left and right

- **GIVEN** Category and Servings placed in `footer`
- **WHEN** the order lists Category before Servings
- **THEN** Category is left-aligned and Servings right-aligned
- **AND** when the order is reversed, Servings is left-aligned and Category right-aligned

#### Scenario: Third element is placed in the center

- **GIVEN** Category and Servings in `footer` with Category first and Servings last
- **WHEN** Prep time is also placed in `footer` and ordered between them
- **THEN** the columns are Category (left), Prep time (center), Servings (right)

### Requirement: Pinned print items stay last

The system SHALL keep non-configurable items last in their zone regardless of the user's order: `Added by: <name>` at the end of the header line, and the cookbook `#page` label as the last footer column.

#### Scenario: Added by stays last in the header

- **GIVEN** a collaborative cookbook recipe added by "Alice", with elements in `header` and a custom order
- **WHEN** the recipe is printed
- **THEN** the header lists the elements in the user's order followed by `Added by: Alice`

#### Scenario: Page number stays the last footer column

- **GIVEN** a cookbook recipe on page 12 with Category and Servings in `footer` and a custom order
- **WHEN** the cookbook is printed
- **THEN** the footer columns are the two elements in the user's order, then `#12`
