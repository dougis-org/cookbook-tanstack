# nav-visibility Specification

## Purpose

Define how authentication-dependent navigation links in the header hamburger sidebar are conditionally rendered based on session state, avoiding hydration flicker and removing hidden items from the DOM.

## Requirements

### Requirement: Hamburger nav hides auth-required items when unauthenticated

The system SHALL hide the "New Recipe" and "Import Recipe" navigation links in the hamburger sidebar when the user is not logged in. When authenticated, "New Recipe" SHALL be visible, and "Import Recipe" SHALL be visible when the user's tier permits importing.

#### Scenario: Links hidden when unauthenticated

- **Given** the user is not logged in (`session` is null)
- **When** the hamburger menu is opened
- **Then** "New Recipe" link is absent from the sidebar nav
- **And** "Import Recipe" link is absent from the sidebar nav

#### Scenario: Links visible when authenticated

- **Given** the user is logged in (`session` is non-null) and has import entitlement
- **When** the hamburger menu is opened
- **Then** "New Recipe" link is visible in the sidebar nav
- **And** "Import Recipe" link is visible in the sidebar nav

#### Scenario: Links remain hidden during session load (isPending)

- **Given** `useAuth()` is in the pending/loading state (`isPending` is true)
- **When** the hamburger menu is opened
- **Then** "New Recipe" and "Import Recipe" links are not shown (treat pending as unauthenticated for display purposes)

### Requirement: Header hamburger nav renders auth-aware items

The header sidebar SHALL conditionally render "New Recipe" and "Import Recipe" based on session state, using the existing `useAuth()` hook.

#### Scenario: Session state change updates nav without page reload

- **Given** the user was logged out and the hamburger menu was open
- **When** the user logs in (session becomes available reactively)
- **Then** the "New Recipe" link appears in the nav without a full page reload, and "Import Recipe" appears if the user's tier permits importing

### Requirement: Reliability of auth-aware navigation

The header sidebar SHALL keep auth-required navigation links hidden while session state is pending so SSR hydration does not flicker.

#### Scenario: Nav does not flicker on hydration

- **Given** the page is SSR-rendered and hydrating on the client
- **When** the session is loading (`isPending` is true)
- **Then** the nav links are hidden (not briefly shown then hidden), preventing a flash of unauthenticated content

### Requirement: Accessibility of hidden navigation links

The header sidebar SHALL omit hidden navigation links from the DOM rather than hiding them with CSS so assistive technologies do not encounter them.

#### Scenario: Hidden links are fully removed from DOM, not just visually hidden

- **Given** the user is not logged in
- **When** the hamburger menu renders
- **Then** "New Recipe" and "Import Recipe" are absent from the DOM (not `display:none` or `visibility:hidden`), so screen readers do not encounter them
