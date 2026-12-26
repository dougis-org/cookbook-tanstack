# readme-update Specification

## Purpose

Keep `README.md` accurate about the project's integrations and technology stack.

## Requirements

### Requirement: README describes the current integrations and stack

`README.md` SHALL describe the backend API (tRPC), the database (MongoDB with Mongoose) and authentication (Better Auth) as integrated, and SHALL list TanStack Start, TanStack Router, React 19, Tailwind CSS, tRPC, Better Auth, MongoDB with Mongoose, TypeScript, Vite and Nitro in its tech stack.

#### Scenario: Reader checks the tech stack

- **Given** the repository's `README.md`
- **When** a reader looks up the tech stack
- **Then** every technology named in this requirement is listed
