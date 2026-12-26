# account-upgrade-cta Specification

## Purpose

Defines the dynamic next-tier upgrade CTA button and layout order within `/account`'s tier card, along with `/pricing` `focus` query parameter validation.

## Requirements

### Requirement: Dynamic Upgrade CTA Button

The system SHALL render a primary action button on `/account` that targets the user's immediate next subscription tier and shows its display name and monthly price.

#### Scenario: Active user with a next tier available

- **Given** an authenticated user with current tier `"home-cook"` (whose next tier is `"prep-cook"` with monthly price `$2.99`)
- **When** the user visits `/account`
- **Then** a primary CTA button is visible with the label `"Upgrade to Prep Cook — $2.99/mo"`
- **And** the button links to `/pricing?focus=prep-cook`

#### Scenario: Active user already on the top tier

- **Given** an authenticated user with current tier `"executive-chef"` (which has no next tier)
- **When** the user visits `/account`
- **Then** no upgrade CTA button is rendered
- **And** a static banner displaying the text `"You're on the top plan"` is visible

### Requirement: Pricing Query Parameter Validation

The system SHALL allow `/pricing` to accept and validate the `focus` query parameter through TanStack Router.

#### Scenario: Route parses search parameters

- **Given** a user navigating to `/pricing?focus=prep-cook`
- **When** the route search validation logic is executed
- **Then** the URL parameter is correctly parsed as `{ focus: "prep-cook" }`
- **And** no router compilation or type-checking errors are generated

### Requirement: /account Tier Layout Hierarchy

The system SHALL render the upgrade CTA block above the next tier preview block in `/account`'s main information card.

#### Scenario: Visual order of upgrade components

- **Given** an authenticated user with current tier `"prep-cook"`
- **When** the user views the tier details card on `/account`
- **Then** the primary CTA button and secondary `"Compare all plans"` link are positioned directly below the usage bars
- **And** the `"Next tier: Sous Chef"` preview box is rendered below the upgrade CTA links
