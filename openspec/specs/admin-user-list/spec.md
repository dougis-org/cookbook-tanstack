# admin-user-list Specification

## Purpose

Defines the `/admin/users` user table display, default tier fallback, load-time target, and single-query user list retrieval.

## Requirements

### Requirement: Display all users with tier in admin UI

The system SHALL display a table of all registered users including email, display name, and current tier when an admin visits `/admin/users`.

#### Scenario: Users listed with tier badges

- **Given** an authenticated admin user
- **When** they visit `/admin/users`
- **Then** a table renders with one row per user showing email, name (or blank if unset), and current tier label

#### Scenario: User with no tier stored defaults to home-cook

- **Given** a user document in MongoDB with no `tier` field
- **When** the admin views the user list
- **Then** that user's tier displays as "Home Cook" (the default tier)

#### Scenario: Empty user list

- **Given** the database contains only the admin user's own record
- **When** the admin views `/admin/users`
- **Then** the table renders with at least one row (the admin themselves)

### Requirement: Admin user list load performance

The system SHALL render the `/admin/users` table within 2 seconds under normal network conditions for databases up to 1,000 users.

#### Scenario: User list load time

- **Given** a database with up to 1,000 users
- **When** the admin loads `/admin/users`
- **Then** the page renders within 2 seconds under normal network conditions

### Requirement: Single-query user list retrieval

The system SHALL return all registered users from `admin.users.list` in a single MongoDB query without pagination.

#### Scenario: No pagination required at this scale

- **Given** user counts expected in the hundreds for this application
- **When** the list query runs
- **Then** all users are returned in a single query (pagination deferred to a future issue if needed)
