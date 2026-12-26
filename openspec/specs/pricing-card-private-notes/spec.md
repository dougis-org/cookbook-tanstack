# pricing-card-private-notes Specification

## Purpose

Define how tier cards on the `/pricing` page display Private Recipe Notes availability and derive all boolean entitlement feature rows through the generic `can()` helper without runtime errors across tiers.

## Requirements

### Requirement: Pricing page tier cards display Private Recipe Notes availability

The `src/routes/pricing.tsx` tier card SHALL include a Private Recipe Notes feature row that reflects entitlement for each tier.

#### Scenario: Sous Chef and Executive Chef cards show Private Recipe Notes available

- **Given** a user views the `/pricing` page
- **When** they inspect the Sous Chef or Executive Chef tier card
- **Then** the card contains a row indicating Private Recipe Notes are included (e.g., "Private notes ✓")

#### Scenario: Home Cook and Prep Cook cards show Private Recipe Notes not included

- **Given** a user views the `/pricing` page
- **When** they inspect the Home Cook or Prep Cook tier card
- **Then** the card contains a row indicating Private Recipe Notes are not included (e.g., "No private notes")

### Requirement: Pricing page uses `can()` for all boolean entitlement rows

The `src/routes/pricing.tsx` tier card SHALL derive all boolean feature rows — private recipes, import, private recipe notes — from the generic `can(capability, tier)` function, not named wrapper imports.

#### Scenario: No wrapper functions imported in pricing.tsx

- **Given** the updated `src/routes/pricing.tsx`
- **When** the import block is inspected
- **Then** `canCreatePrivate` and `canImport` are not imported; `can` is imported instead
- **And** `canCreatePrivate` and `canImport` wrapper functions in `tier-entitlements.ts` are unchanged

#### Scenario: TypeScript compilation succeeds

- **Given** the updated `src/routes/pricing.tsx` using `can('createPrivate', tier)`, `can('import', tier)`, `can('privateRecipeNotes', tier)`
- **When** the TypeScript compiler checks the file
- **Then** no type errors are produced (all three keys are valid members of `keyof typeof CAPABILITY_TIERS`)

### Requirement: Reliability of pricing card rendering across tiers

The `/pricing` page SHALL render all four non-anonymous tier cards with the Private Recipe Notes row without runtime errors for any valid `EntitlementTier`.

#### Scenario: Pricing page renders without error for all tiers

- **Given** the updated `src/routes/pricing.tsx`
- **When** the pricing page is rendered with any valid `EntitlementTier` value
- **Then** no runtime error occurs and all four rendered tier cards (Home Cook, Prep Cook, Sous Chef, Executive Chef; the `anonymous` tier is excluded from the card grid) display the Private Recipe Notes row
