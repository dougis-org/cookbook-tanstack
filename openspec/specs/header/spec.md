# header Specification

## Purpose

Define where the Header's authenticated user link goes at every viewport width.

## Requirements

### Requirement: Header user link navigates to the consolidated account page

The system SHALL point the Header's authenticated user link (the element
showing the user's name/email) at `/account`. The same single link element
SHALL render across all viewport widths: icon-only below the `sm`
breakpoint, and icon plus name/email at `sm:` and above.

#### Scenario: Clicking the Header user link opens the consolidated account page

- **Given** a logged-in user viewing any page with the Header visible
- **When** they click their name/email in the Header
- **Then** they navigate to `/account`, not `/auth/profile`

#### Scenario: Link behavior is consistent at narrow viewport widths

- **Given** a logged-in user on a mobile-width viewport where the Header
  shows the user icon without visible name/email text
- **When** they tap the icon
- **Then** they navigate to `/account`, identical to the desktop-width
  behavior
