# collaboration-notifications Specification

## Purpose

Defines in-app notifications, email alerts, and unread-count index performance for cookbook collaboration invitations, removals, and collaborator recipe activity.

## Requirements

### Requirement: Collaboration Invitation In-App Notification

The system SHALL save a persistent notification card in the database for the recipient when they are added as a collaborator to a cookbook.

#### Scenario: Collaborator added successfully

- **Given** an authenticated Executive Chef user owns a cookbook
- **When** they add another user as an editor or viewer collaborator
- **Then** a `Notification` record is created in the database with recipient `userId`, type `'collaboration_invited'`, and `senderId` set to the owner's ID
- **And** the notification's payload contains the `cookbookId` and the `cookbookTitle`

#### Scenario: Removed collaborator is notified

- **Given** a user is a collaborator on a cookbook
- **When** the owner removes them from the collaborators list
- **Then** a `Notification` record is created for the removed user with type `'collaboration_removed'` and the sender set to the owner

### Requirement: Collaboration Invitation Email Alert

The system SHALL send an immediate email alert to the invited user when they are added as a collaborator.

#### Scenario: Deliver email alert using Mailtrap

- **Given** a collaborator is successfully added to a cookbook
- **When** the database transaction commits
- **Then** the server asynchronously triggers the email transport
- **And** sends an email to the collaborator's registered address containing the inviter's name, the cookbook name, the role, and a direct link to the cookbook detail page

### Requirement: Collaboration Activity Notification

The system SHALL notify the cookbook owner when an editor collaborator performs a modification on the cookbook.

#### Scenario: Collaborator adds a recipe to a shared cookbook

- **Given** User A is an editor collaborator on a cookbook owned by User B
- **When** User A adds a recipe to the cookbook
- **Then** a `Notification` record of type `'recipe_added'` is created for User B, identifying User A as the sender
- **And** the payload contains the `cookbookId`, `cookbookTitle`, `recipeId`, and `recipeTitle`

#### Scenario: Owner modifies their own cookbook

- **Given** User B is the owner of a cookbook
- **When** User B adds a recipe to their own cookbook
- **Then** no notification is created

### Requirement: Performance (Unread Count Query)

The system SHALL serve `unreadCount` queries via a `{ userId: 1, read: 1 }` compound index on `Notification` so header unread counts resolve in under 20 milliseconds under standard load.

#### Scenario: Fetching header unread notifications count

- **Given** a user has multiple notifications in the database
- **When** they navigate between pages
- **Then** the `unreadCount` query resolves via an index-only scan on `{ userId: 1, read: 1 }` without scanning any table documents
- **And** the query response returns in less than 20 milliseconds under standard load
