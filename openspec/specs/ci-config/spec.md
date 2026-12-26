# ci-config Specification

## Purpose

Defines Playwright E2E webServer timeout configuration and documentation requirements in `playwright.config.ts` so CI startup headroom is justified and explicit.

## Requirements

### Requirement: `webServer.timeout` is justified and documented

The Playwright `webServer.timeout` in `playwright.config.ts` SHALL be set to a value that reliably accommodates the production server's measured startup time in CI, with an inline comment explaining the rationale.

#### Scenario: health check succeeds before timeout in CI

- **Given** `webServer.timeout` is set to the chosen value (≥ 60000ms)
- **When** the CI E2E step starts the production server and Playwright polls the health check URL
- **Then** the server responds before the timeout elapses and no `WebServer timed out` error appears in the E2E step log

#### Scenario: timeout value is documented in code

- **Given** `playwright.config.ts` is reviewed
- **When** the `webServer.timeout` field is inspected
- **Then** an inline comment explains the chosen value and references the measured or estimated server startup time
