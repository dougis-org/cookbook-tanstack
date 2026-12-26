# migration-hidden-by-tier Specification

## Purpose

To be written (TOOLS-16 task 7).

## Requirements

### Requirement: Migration script backfills hiddenByTier on existing documents

The system SHALL provide an idempotent migration script that sets `hiddenByTier: false` on all existing Recipe and Cookbook documents that lack the field.

#### Scenario: First run backfills all documents

- **Given** a database with N Recipe documents and M Cookbook documents, none having a `hiddenByTier` field
- **When** `npm run db:migrate-hidden-by-tier` is executed
- **Then** all N Recipe documents and M Cookbook documents have `hiddenByTier: false`; script exits with code 0 and logs modified counts

#### Scenario: Second run is a no-op

- **Given** all Recipe and Cookbook documents already have `hiddenByTier` set
- **When** `npm run db:migrate-hidden-by-tier` is executed again
- **Then** `modifiedCount` is 0 for both collections; no documents are overwritten; script exits with code 0

#### Scenario: Script handles missing MONGODB_URI

- **Given** `MONGODB_URI` environment variable is not set
- **When** the migration script is invoked
- **Then** the script logs an error and exits with code 1 without connecting to any database

### Requirement: Operability

#### Scenario: Safe to run on production data

- **Given** a production database with existing Recipe and Cookbook documents
- **When** the migration script runs
- **Then** only documents missing `hiddenByTier` are modified; no existing field values are overwritten; script is safe to run during off-hours without downtime
