# logo-rebrand Specification

## Purpose

Defines the custom inline SVG `LogoMark` brand mark component and its usage in the landing page hero and application header chrome with automatic theme-color inheritance.

## Requirements

### Requirement: Brand Mark Component (LogoMark)

The system SHALL render the custom SVG logo mark component in frontend views.

#### Scenario: Renders with custom size and class

- **Given** the `LogoMark` component is rendered with `size={48}` and `className="text-cyan-400"`
- **When** the page mounts
- **Then** the rendered SVG element has a width of `48px`, a height of `48px`, and the CSS class `text-cyan-400`.

### Requirement: Landing Page Hero Branding

The system SHALL render the custom brand mark instead of the Lucide ChefHat icon in the marketing hero.

#### Scenario: Hero brand mark visible

- **Given** an anonymous visitor lands on the landing page `/`
- **When** the hero section renders
- **Then** they see the custom Open Book + Steam brand mark rendered in the hero section, and they do not see the generic ChefHat icon.

### Requirement: Chrome Header Branding

The system SHALL render the custom brand mark instead of the Lucide ChefHat icon in the app chrome.

#### Scenario: Header brand marks visible

- **Given** a user is on any page with the header chrome
- **When** the header navigation mounts
- **Then** both the desktop branding link and the mobile drawer sidebar render the custom Open Book + Steam brand mark.

### Requirement: Static inline SVG rendering of brand mark

The system SHALL render the `LogoMark` brand mark as an inline SVG during initial render without asynchronous asset fetching.

#### Scenario: Latency and bundle impact

- **Given** a standard mobile device loading the landing page `/`
- **When** the page is requested
- **Then** the brand mark SVG is rendered statically in the initial HTML paint without any async JS network fetch.

### Requirement: Operability (Theming)

The system SHALL style `LogoMark` strokes using `currentColor` so the brand mark inherits active theme colors automatically.

#### Scenario: Theme responsiveness

- **Given** the application theme changes between light and dark modes
- **When** a user clicks the theme selector button
- **Then** the brand mark color automatically transitions to the correct theme color using `stroke="currentColor"`.
