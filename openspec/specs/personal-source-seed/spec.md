# personal-source-seed Specification

## Purpose

To be written (TOOLS-16 task 7).

## Requirements

### Requirement: Seeding Personal Source

The system SHALL idempotently seed a default "Personal" source with slug "personal" and name "Personal" upon database seeding.

#### Scenario: Running db:seed on clean database seeds Personal source

- **Given** the database contains no sources with slug "personal"
- **When** `npm run db:seed` is executed
- **Then** a source with slug "personal" and name "Personal" is created in the database

#### Scenario: Running db:seed when Personal source exists is idempotent

- **Given** the database already contains a source with slug "personal" and name "Personal"
- **When** `npm run db:seed` is executed
- **Then** no duplicate source document is created and no error is thrown, leaving exactly one source with slug "personal" in the database

### Requirement: Performance

See functional scenarios. No latency budget or throughput limits affected.

### Requirement: Security

See functional scenarios. No new access control properties introduced.

### Requirement: Reliability

#### Scenario: Idempotency under concurrent runs

- **Given** the database seeding script runs concurrently or is called repeatedly
- **When** multiple upsert operations for slug "personal" are requested
- **Then** the database enforces exactly one document with slug "personal" and any duplicate key errors are handled gracefully without application crash
