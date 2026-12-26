# factory-options Specification

## Purpose

Define the shared TanStack Router mock factories in `src/test-helpers/mocks.ts`: the options they accept and what each one returns.

## Requirements

### Requirement: `RouterMockOptions` interface exported from `src/test-helpers/mocks.ts`

The system SHALL export a `RouterMockOptions` TypeScript interface with optional `params`, `search`, and `extras` fields, typed for discoverability.

#### Scenario: TypeScript consumers get type safety

- **Given** a test author writes `createRouterMock({ params: { recipeId: 'r1' } })`
- **When** TypeScript compiles the test
- **Then** there are no type errors

#### Scenario: Unknown option key rejected

- **Given** a test author writes `createRouterMock({ typo: 'x' })`
- **When** TypeScript compiles the test
- **Then** a compile-time error is raised ("Object literal may only specify known properties")

### Requirement: `createRouterMockForHooks` export

The system SHALL export `createRouterMockForHooks(useRouteContextFn)` that returns a mock object with only `getRouteApi`.

#### Scenario: `getRouteApi` mock wired correctly

- **Given** `createRouterMockForHooks(() => mockCtx)` is passed to `vi.mock`
- **When** code under test calls `getRouteApi('__root__').useRouteContext()`
- **Then** it returns `mockCtx`

### Requirement: `createRouterMock` return type includes all previously-inline mock fields

`createRouterMock` SHALL return an object containing `createFileRoute`, `Link`, `redirect`, `useNavigate`, and any fields passed via `extras`.

#### Scenario: All base fields present

- **Given** `createRouterMock()` called with no options
- **When** the return value is inspected
- **Then** it contains `createFileRoute`, `Link`, `redirect`, `useNavigate`

#### Scenario: Extras merged

- **Given** `createRouterMock({ extras: { Outlet: () => null } })`
- **When** the return value is inspected
- **Then** it contains `Outlet` in addition to all base fields

### Requirement: Operability

The system SHALL export both router mock factories from `@/test-helpers/mocks`, so test authors can find them in one module.

#### Scenario: Factory is discoverable

- **Given** a developer is writing a new route test
- **When** they import from `@/test-helpers/mocks`
- **Then** TypeScript autocomplete surfaces `createRouterMock` and `createRouterMockForHooks`
