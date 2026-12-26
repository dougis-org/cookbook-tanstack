# library-sharing-optimistic-ui Specification

## Purpose

Defines optimistic UI behavior for inviting and revoking library shares in "Libraries You Share", including the reusable `optimisticListMutation` helper, rapid concurrent invites, inverse-operation rollback, and accessible pending and error states.

## Requirements

### Requirement: Optimistic invite with pending row

The system SHALL, when an Executive Chef selects a user in "Libraries You Share", immediately add a pending row for that user to the list and clear the search input, without waiting for the server response.

#### Scenario: Pending row appears immediately

- **Given** the share list contains one row ("Alice") and the `shareLibrary` request has not resolved
- **When** the user selects "Bob" from the search results
- **Then** a row for "Bob" is present synchronously, has `aria-busy="true"`, shows "Sharing…", and the search input value is empty

#### Scenario: Pending row has no Revoke

- **Given** a pending row for "Bob" is displayed
- **When** the row is inspected
- **Then** it contains no Revoke control, and "Alice"'s row still does

#### Scenario: Pending row becomes a real row on success

- **Given** a pending row for "Bob" and a `shareLibrary` request that resolves
- **When** the `myLibraryShares` refetch returns a row for "Bob" with a server id
- **Then** the row is no longer `aria-busy`, shows the shared date, and has a Revoke control

#### Scenario: Invite failure reverts

- **Given** a pending row for "Bob" and a `shareLibrary` request that rejects with message "Already sharing your library with this user"
- **When** the rejection occurs
- **Then** the "Bob" row is removed, other rows are unchanged, and an element with `role="alert"` contains "Bob" and the server message

#### Scenario: Recipient already listed

- **Given** the list already contains a row for recipient "Alice"
- **When** the user selects "Alice" again
- **Then** no second "Alice" row is added to the list

### Requirement: Rapid invites

The system SHALL keep the search input and result buttons enabled while one or more invites are in flight.

#### Scenario: Second invite while first is pending

- **Given** an invite for "Bob" is in flight
- **When** the user searches for and selects "Carol"
- **Then** the input and result buttons were enabled before the click, a second `shareLibrary` call is made for "Carol", and both "Bob" and "Carol" pending rows are displayed

#### Scenario: Overlapping invites, first fails

- **Given** invites for "Bob" and "Carol" are both in flight
- **When** "Bob"'s request rejects while "Carol"'s is still pending
- **Then** the "Bob" row is removed and "Carol"'s pending row remains

### Requirement: Optimistic revoke

The system SHALL remove a share row from "Libraries You Share" immediately when its Revoke control is activated, and restore it at its original position if the request fails.

#### Scenario: Row removed immediately

- **Given** rows "Alice" and "Bob" and a `revokeLibraryShare` request that has not resolved
- **When** the user activates Revoke on "Alice"
- **Then** the "Alice" row is absent synchronously and "Bob" remains

#### Scenario: Revoke failure reverts

- **Given** the user revoked "Alice" (first row) and the request rejects
- **When** the rejection occurs
- **Then** "Alice" is displayed again as the first row and an element with `role="alert"` is shown

#### Scenario: Overlapping revokes, first fails

- **Given** revokes for "Alice" and "Bob" are both in flight
- **When** "Alice"'s request rejects while "Bob"'s is pending
- **Then** "Alice" reappears and "Bob" remains absent

### Requirement: Shared optimistic list helper

The system SHALL provide a reusable helper that produces `onMutate`/`onError`/`onSettled` handlers for a list query from an apply function and an inverse revert function, with rollback by inverse operation and invalidation deferred until no other mutation of the same key is in flight.

#### Scenario: Apply and revert

- **Given** a query cache list `[a, b]` and a helper whose `apply` appends `c`
- **When** `onMutate` runs and then `onError` runs
- **Then** the cache is `[a, b, c]` after `onMutate` and `[a, b]` after `onError`

#### Scenario: Revert does not discard unrelated changes

- **Given** two mutations whose `apply` appended `c` and `d`
- **When** the first mutation's `onError` runs
- **Then** the cache contains `d` but not `c`

#### Scenario: Guarded invalidation

- **Given** two mutations sharing a `mutationKey` are in flight
- **When** the first settles
- **Then** the query is not invalidated; when the last settles, it is invalidated exactly once

#### Scenario: In-flight refetch is cancelled before apply

- **Given** a refetch of the list is in flight
- **When** `onMutate` runs
- **Then** the refetch is cancelled before the optimistic change is applied

### Requirement: List-driven pending state

The system SHALL reflect invite and revoke state through the list contents (pending and removed rows) rather than by disabling the search input, result buttons, or per-row Revoke button for the duration of the request.

#### Scenario: Invite no longer locks the input

- **Given** an invite is in flight
- **When** the input is inspected
- **Then** it is not `disabled`, and no separate "Sharing…" paragraph is shown under it (the pending row carries that label)

#### Scenario: Revoke no longer shows "Revoking…"

- **Given** a revoke is in flight
- **When** the list is inspected
- **Then** the revoked row is absent and no "Revoking…" label is rendered

### Requirement: Immediate optimistic UI feedback

The system SHALL reflect invite and revoke mutations in the share list synchronously within the same React flush without waiting for the network response.

#### Scenario: Immediate feedback

- **Given** a deferred (never-resolving) mutation request in a test
- **When** the user triggers invite or revoke
- **Then** the list reflects the change in the same React `act` flush, with no dependency on the network promise

### Requirement: Server-state convergence after optimistic mutations

The system SHALL invalidate `myLibraryShares` once all in-flight share mutations settle so the displayed list converges to server state.

#### Scenario: Convergence with server state

- **Given** any sequence of overlapping invites/revokes with mixed success and failure
- **When** all mutations have settled
- **Then** `myLibraryShares` is invalidated and the displayed list equals the refetched server list

### Requirement: Accessible pending and error announcements

The system SHALL expose pending invite rows with `aria-busy="true"` and mutation failure messages with `role="alert"`.

#### Scenario: Accessible pending and error state

- **Given** a pending invite row and a failed invite
- **When** queried by accessibility attributes
- **Then** the pending row exposes `aria-busy="true"` and the failure message is exposed via `role="alert"`
