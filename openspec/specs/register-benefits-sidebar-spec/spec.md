# register-benefits-sidebar-spec Specification

## Purpose

Render a responsive two-column registration page with a five-point My CookBooks benefits sidebar, legal consent links to Terms and Privacy Policy below the submit button, and configurable width on `AuthPageLayout`.

## Requirements

### Requirement: Register Benefits Sidebar

The system SHALL render a conversion-optimized registration sidebar showing the 5 key benefits of "My CookBooks" in a responsive multi-column layout, ensuring user reassurance on visitor onboarding.

#### Scenario: Rendering benefits sidebar on desktop (≥ 768px / md breakpoint)

- **Given** a guest user navigating to `/auth/register` on a viewport of width 1024px
- **When** the registration page renders
- **Then** the auth card expands up to `max-w-3xl` and displays a two-column grid showing the registration fields on the left column, and the benefits sidebar on the right column.

#### Scenario: Stacking benefits sidebar on mobile (< 768px / md breakpoint)

- **Given** a guest user navigating to `/auth/register` on a viewport of width 375px
- **When** the page renders
- **Then** the benefits sidebar displays cleanly directly above the registration form inputs.

#### Scenario: Interactive hover states on benefits bullets

- **Given** the registration benefits sidebar is rendered on screen
- **When** the user hovers over a specific benefit bullet point
- **Then** the small accent-colored Lucide checkmark scales up smoothly (`scale-110`) and the benefit description text highlights to `--theme-fg`.

### Requirement: Legal Consent Microcopy

The system SHALL render a small-print legal consent statement underneath the Create Account submit button linking to the Terms and Privacy Policy pages.

#### Scenario: Displaying legal links inside RegisterForm

- **Given** a guest user viewing the registration form
- **When** the form is displayed
- **Then** the text "By creating an account you agree to our Terms and Privacy Policy." is rendered beneath the submit button as `text-xs text-[var(--theme-fg-subtle)]`, with "Terms" linking to `/terms` and "Privacy Policy" linking to `/privacy-policy` as hover-accented `<Link>` elements.

### Requirement: Customizable Auth Layout Wrapper Sizing

The system SHALL allow the enclosing `AuthPageLayout` wrapper to support dynamic width adjustments to permit wider multi-column component cards while keeping default narrow forms centered.

#### Scenario: Dynamic Max Width Class Binding

- **Given** the `AuthPageLayout` component is mounted
- **When** an optional `maxWidth` property (such as `"max-w-3xl"`) is supplied
- **Then** the card outer wrapper replaces the default `"max-w-md"` class with `"max-w-3xl"`.

### Requirement: Performance

The system SHALL render the registration page layout without layout shift or hydration mismatches.

#### Scenario: Latency budget / layout shift

- **Given** a user loading the registration page under standard connection speeds
- **When** the page renders
- **Then** the Cumulative Layout Shift (CLS) score remains `0.0` with no visual reflows or hydration mismatches.

### Requirement: Security

The system SHALL use internal router links for Terms and Privacy Policy transitions to prevent open redirect risks.

#### Scenario: Link tag safety

- **Given** a user clicking the Terms or Privacy Policy links
- **When** the link fires
- **Then** the router securely handles local transitions, preventing open redirect risks.
