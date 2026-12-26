# no-inline-router-mocks Specification

## Purpose

Define the shared `createRouterMock` test helper in `src/test-helpers/mocks.ts` used by Vitest unit and route tests to mock `@tanstack/react-router`.

## Requirements

### Requirement: `createRouterMock` in `src/test-helpers/mocks.ts`

The system SHALL export `createRouterMock(opts?)` accepting optional `params`, `search`, and `extras` options, and a unified `Link` that supports optional `params` prop URL substitution.

#### Scenario: Default call (no options)

- **Given** a test file calls `vi.mock('@tanstack/react-router', () => createRouterMock())`
- **When** the mocked module is used in a component under test
- **Then** `Link` renders an `<a>` with `href={to}`, `useParams()` returns `{}`, `useSearch()` returns `{}`, `redirect(opts)` returns `{ type: 'redirect', options: opts }`, `useNavigate()` returns a `vi.fn()`

#### Scenario: Custom params and search

- **Given** a test file calls `createRouterMock({ params: { cookbookId: 'cb-1' }, search: { displayonly: '1' } })`
- **When** a component calls `Route.useParams()` and `Route.useSearch()`
- **Then** they return `{ cookbookId: 'cb-1' }` and `{ displayonly: '1' }` respectively

#### Scenario: Link with params substitution

- **Given** a component renders `<Link to="/cookbooks/$cookbookId/recipes" params={{ cookbookId: 'abc' }}>`
- **When** rendered in a test using the mocked `Link`
- **Then** the rendered `<a>` has `href="/cookbooks/abc/recipes"`

#### Scenario: Extras pass-through

- **Given** a test file calls `createRouterMock({ extras: { Outlet: () => null } })`
- **When** the mocked module is imported
- **Then** `Outlet` is available on the mock and renders null
