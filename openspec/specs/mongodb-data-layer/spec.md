# mongodb-data-layer Specification

## Purpose

Define the MongoDB and Mongoose data layer for the application, including connection management, non-authentication Mongoose models, Better-Auth's single-source-of-truth MongoDB adapter, ObjectId validation, taxonomy seeding, integration test database setup, environment configuration, and Recipe query indexes.

## Requirements

### Requirement: MongoDB connection singleton
The system SHALL establish a single Mongoose connection to MongoDB using `MONGODB_URI` environment variable, exported from `src/db/index.ts`. The connection SHALL throw an error on startup if `MONGODB_URI` is not set.

#### Scenario: Missing MONGODB_URI
- **WHEN** the server starts without `MONGODB_URI` set
- **THEN** the application throws an explicit error: "MONGODB_URI environment variable is not set"

#### Scenario: Successful connection
- **WHEN** `MONGODB_URI` is valid and MongoDB is reachable
- **THEN** Mongoose connects and the db module exports the mongoose instance without error

### Requirement: Mongoose models replace Drizzle schema
The system SHALL define Mongoose models in `src/db/models/` for non-authentication entities (Recipe, Cookbook, Classification, Source, Meal, Course, Preparation, RecipeLike, and optional Verification if used by hooks), barrel-exported from `src/db/models/index.ts`. Authentication entities (User, Session, Account) are managed exclusively by Better-Auth and SHALL NOT have Mongoose models.

#### Scenario: Recipe model with embedded taxonomy arrays exists
- **WHEN** a Recipe document is created
- **THEN** it SHALL contain `mealIds`, `courseIds`, and `preparationIds` as arrays of ObjectId references, replacing the junction collections

#### Scenario: Cookbook model with embedded recipe entries exists
- **WHEN** a Cookbook document is created
- **THEN** it SHALL contain a `recipes` array of `{ recipeId: ObjectId, orderIndex: number }` subdocuments, replacing the `cookbook_recipes` junction collection

#### Scenario: RecipeLike is a separate collection
- **WHEN** a user likes a recipe
- **THEN** a RecipeLike document is created in its own collection with `userId`, `recipeId`, and `createdAt` fields

#### Scenario: No application-defined User, Session, or Account models
- **WHEN** the application initializes
- **THEN** `src/db/models/index.ts` SHALL NOT export User, Session, or Account models; all authentication state is delegated to Better-Auth

### Requirement: Better-Auth uses MongoDB adapter (single source of truth)
The system SHALL configure Better-Auth using `mongodbAdapter` (native MongoDB driver) as the exclusive manager of authentication collections. All user, session, account, and verification data SHALL reside in Better-Auth's MongoDB collections (singular names: `user`, `session`, `account`, `verification`). Application code SHALL NOT directly query or write to the legacy `users`, `sessions`, or `accounts` collections.

#### Scenario: Auth tables stored exclusively in Better-Auth collections
- **WHEN** a user registers or logs in
- **THEN** Better-Auth reads and writes user, session, account, and verification documents to its own singular-named collections in MongoDB

#### Scenario: No direct queries to legacy auth collections
- **WHEN** the application code runs
- **THEN** all references to the legacy plurally-named `users`, `sessions`, and `accounts` collections are removed; grep/audit confirms zero references

#### Scenario: No separation of auth DB connection
- **WHEN** the application initializes
- **THEN** Better-Auth shares the MongoDB connection established by Mongoose (no second connection string or client instantiation)

### Requirement: tRPC ID validators accept ObjectId strings
All tRPC router input schemas that validate IDs SHALL accept only 24-character hexadecimal strings, the MongoDB ObjectId format, and SHALL reject anything else during input validation.

#### Scenario: Valid ObjectId accepted
- **WHEN** a tRPC procedure receives a valid 24-char hex ObjectId as an ID parameter
- **THEN** the request succeeds and the document is found

#### Scenario: Invalid ID rejected at input validation
- **WHEN** a tRPC procedure receives a UUID or any other string that is not a 24-character hex ObjectId
- **THEN** input validation fails with a `BAD_REQUEST` error and no query runs

### Requirement: Taxonomy seeds work with MongoDB
The system SHALL provide idempotent seed scripts in `src/db/seeds/` that insert meals, courses, and preparations into their respective MongoDB collections. Seeds SHALL use `updateOne` with `upsert: true` keyed on `slug` to remain idempotent.

#### Scenario: Seeding runs on empty database
- **WHEN** `npm run db:seed` is run on an empty MongoDB instance
- **THEN** all taxonomy documents are created with correct `name`, `slug`, and timestamp fields

#### Scenario: Seeding is idempotent
- **WHEN** `npm run db:seed` is run twice
- **THEN** no duplicate documents are created and no errors are thrown

### Requirement: Integration tests use mongodb-memory-server
All Vitest integration tests that interact with the database SHALL share one `mongodb-memory-server` replica set, started once in global setup, unless `TEST_MONGODB_URI` names a running server. All test files SHALL use one shared test database and clean up only the data they create.

#### Scenario: Tests run without Docker
- **WHEN** `npm run test` is executed without Docker running
- **THEN** all database integration tests pass using the in-memory server

#### Scenario: Test isolation per suite
- **WHEN** multiple test files run in parallel
- **THEN** they use the same database with unique data, and each file removes only its own records

### Requirement: Environment variable migration
The environment configuration SHALL replace `DATABASE_URL` (PostgreSQL connection string) with `MONGODB_URI` (MongoDB connection string). `.env.example` SHALL document the default local development value (e.g., `mongodb://localhost:27017/cookbook`).

#### Scenario: Local development default
- **WHEN** a developer copies `.env.example` to `.env.local` without modification
- **THEN** the application connects to a local MongoDB instance on the default port

#### Scenario: Atlas connection string accepted
- **WHEN** `MONGODB_URI` is set to a valid MongoDB Atlas SRV connection string
- **THEN** the application connects to Atlas without code changes

### Requirement: Recipe schema indexes foreign key filter fields
The Recipe Mongoose schema SHALL define compound ascending indexes on all fields used in `$in` filter predicates by the recipe list query, paired with `createdAt: -1` to support sort-by-date queries: `classificationId`, `sourceId`, `mealIds`, `courseIds`, `preparationIds`, and `isPublic`.

#### Scenario: classificationId compound index exists
- **WHEN** the Recipe Mongoose schema is inspected
- **THEN** a `{ classificationId: 1, createdAt: -1 }` index SHALL be declared on `recipeSchema`

#### Scenario: sourceId compound index exists
- **WHEN** the Recipe Mongoose schema is inspected
- **THEN** a `{ sourceId: 1, createdAt: -1 }` index SHALL be declared on `recipeSchema`

#### Scenario: mealIds multikey compound index exists
- **WHEN** the Recipe Mongoose schema is inspected
- **THEN** a `{ mealIds: 1, createdAt: -1 }` index SHALL be declared on `recipeSchema` (MongoDB creates a multikey index automatically for array fields)

#### Scenario: courseIds compound index exists
- **WHEN** the Recipe Mongoose schema is inspected
- **THEN** a `{ courseIds: 1, createdAt: -1 }` index SHALL be declared on `recipeSchema`

#### Scenario: preparationIds compound index exists
- **WHEN** the Recipe Mongoose schema is inspected
- **THEN** a `{ preparationIds: 1, createdAt: -1 }` index SHALL be declared on `recipeSchema`

#### Scenario: isPublic compound index exists
- **WHEN** the Recipe Mongoose schema is inspected
- **THEN** a `{ isPublic: 1, createdAt: -1 }` index SHALL be declared on `recipeSchema`
