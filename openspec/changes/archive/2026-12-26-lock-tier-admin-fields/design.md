## Context

- Relevant architecture / dependencies / interfaces touched: `user.additionalFields` in `src/lib/auth.ts`, used by the Better Auth sign-up and update-user endpoints.

## Goals / Non-Goals

- Technical goals and non-goals beyond the proposal: keep both fields readable in the session.

## Decisions

### Decision 1: Set `input: false` on both fields

- Chosen: Better Auth's own setting for server-only fields. Sign-up ignores the values and stores the defaults, and update-user returns 400. For `false` or an empty string, Better Auth drops the field and saves the rest, which is safe because the stored value does not change. Alternatives: a `before` hook that strips the fields, which has to list every endpoint; a validator, which would still let users submit allowed values.
- Proposal element addressed: refuse client-supplied values.
- Requirements and testability (functional / non-functional): security, tested through the real request handler for both endpoints.

## Risks / Trade-offs

- Client types change / components that read `tier` or `isAdmin` stop compiling / `tsc` checks this.

## Rollback / Mitigation

- Reverting reopens the hole, so fix forward. No data migration.

## Operational Blocking Policy

- After two fix rounds on a blocked check or review, stop and ask the owner.

## Open Questions

- None.
