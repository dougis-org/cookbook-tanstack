# recipe-notes-upgrade-nudge Specification

## Purpose

Defines the inline nudge shown in the recipe notes slot to users who cannot use private notes, with copy and a link for anonymous, below-tier and downgraded users.

## Requirements

### Requirement: `RecipeNotesUpgradeNudge` component

The system SHALL render an inline upgrade nudge in the recipe notes slot when the caller is not entitled to read or write private recipe notes, with copy and CTA varying by the caller's entitlement state.

#### Scenario: Anonymous user sees login nudge

- **Given** the component is rendered with `state="anonymous"`
- **When** the component mounts
- **Then** the text "Login or register to save private notes on any recipe." is visible
- **And** a link labelled "Login" is rendered with `href="/auth/login"`
- **And** no note body content is rendered

#### Scenario: Below-tier user sees upgrade nudge

- **Given** the component is rendered with `state="below-tier"`
- **When** the component mounts
- **Then** the text "Private notes are part of Sous Chef. Upgrade to add notes to any recipe you can view." is visible
- **And** a link labelled "Upgrade" is rendered with `href="/pricing"`
- **And** no note body content is rendered

#### Scenario: Downgraded user sees note-saved nudge

- **Given** the component is rendered with `state="hidden-by-downgrade"`
- **When** the component mounts
- **Then** the text "Your notes are saved. Upgrade to Sous Chef to see and edit them again." is visible
- **And** a link labelled "Upgrade" is rendered with `href="/pricing"`
- **And** no note body content is rendered

#### Scenario: Component structure uses adblock-safe classnames

- **Given** the component renders in any state
- **When** the DOM is inspected
- **Then** the container carries class `up-card`
- **And** the copy text element carries class `up-body`
- **And** the CTA link carries class `up-cta`
- **And** no classname matches `.ad-*`, `.promo-*`, `.sponsor-*`, or `.banner-*` patterns

#### Scenario: CTA is an accessible link

- **Given** the component renders in any state
- **When** the DOM is inspected
- **Then** the CTA is rendered as an `<a>` element (via `<Link>` from `@tanstack/react-router`)
- **And** the link has a descriptive accessible name ("Login" or "Upgrade")

### Requirement: Security of the recipe notes upgrade nudge

The `RecipeNotesUpgradeNudge` component SHALL NOT accept or render note body content, so stored notes cannot reach unentitled callers through this component.

#### Scenario: Component cannot receive note content

- **Given** a caller renders `RecipeNotesUpgradeNudge` for an anonymous, below-tier or downgraded user
- **When** the component's props are inspected
- **Then** the only prop is `state`
- **And** the rendered output contains only the fixed copy and link for that state
