# trpc-request-context Specification

## Purpose

Define per-request lazy resolution, memoization, and fail-loud error handling for collaborative cookbook IDs (`getCollabCookbookIds`) in the tRPC request context (`src/server/trpc/context.ts`).

## Requirements

### Requirement: Collaboration cookbook ID resolution is scoped, memoized, and fails loud

The system SHALL resolve `collabCookbookIds` lazily only when a `cookbooks` procedure reads it, memoize the lookup within each request, and reject lookup failures with a retry-friendly `TRPCError` instead of propagating raw exceptions or degrading to an empty list.

#### Scenario: Successful resolution is unaffected and memoized across multiple reads in one request

- **Given** an authenticated user who collaborates on one or more cookbooks
- **When** a `cookbooks` procedure that reads the collaboration IDs more than once within a single request (e.g. `printById`, which uses the value for two visibility filters and one authorization check) is invoked
- **Then** the resolved list of cookbook IDs matches what a direct `Collaborator.find()` query for that user would return
- **And** the underlying `Collaborator` lookup executes exactly once for that request

#### Scenario: Lookup failure inside a cookbooks procedure surfaces as a retryable error

- **Given** the underlying `Collaborator` lookup will fail (e.g. a database error)
- **When** a `cookbooks` router procedure that reads the collaboration IDs is invoked
- **Then** the procedure call rejects with a `TRPCError` of code `INTERNAL_SERVER_ERROR` and a message instructing the caller to retry
- **And** no cookbook or recipe data is returned as if the user had no collaborations

#### Scenario: Non-cookbooks procedures are unaffected by lookup failure and never trigger the lookup

- **Given** the underlying `Collaborator` lookup will fail if invoked
- **When** a procedure that does not read collaboration IDs (e.g. a `recipes`, `privateRecipeNotes`, or `alexa` router procedure) is invoked in the same request lifecycle
- **Then** the procedure call succeeds normally, unaffected by the lookup's failure
- **And** the `Collaborator` lookup is never invoked for that request

### Requirement: Performance

The tRPC request context SHALL execute at most one `Collaborator.find()` query per request regardless of how many times `getCollabCookbookIds()` is read.

#### Scenario: At most one underlying query per request regardless of read count

- **Given** a single request that reads the collaboration IDs from more than one call site (as in the `printById` procedure, which reads the value at three points)
- **When** the request completes
- **Then** the underlying `Collaborator.find()` query has executed at most once for that request

### Requirement: Reliability

A `Collaborator` lookup failure in one request SHALL NOT be cached across or poison subsequent requests.

#### Scenario: A transient lookup failure does not poison subsequent, unrelated requests

- **Given** the underlying `Collaborator` lookup fails for one request and then recovers (e.g. a transient database blip clears)
- **When** a new, separate request from any user is subsequently handled
- **Then** that new request's collaboration ID resolution is attempted independently and succeeds normally
- **And** no cached failure or cached empty result from the prior request is reused
