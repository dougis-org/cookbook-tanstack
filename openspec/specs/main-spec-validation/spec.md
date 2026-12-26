# main-spec-validation Specification

## Purpose

Keep every main spec readable by OpenSpec and limited to current behavior, so people and agents can rely on `openspec/specs/` as the description of the system.

## Requirements

### Requirement: Main specs pass strict validation

Every spec under `openspec/specs/` SHALL pass `openspec validate --specs --strict` with no errors or warnings.

#### Scenario: All main specs are valid

- **Given** a checkout of the default branch
- **When** `openspec validate --specs --strict` runs
- **Then** it exits 0 and reports 0 failed specs

### Requirement: CI rejects invalid main specs

CI SHALL run strict validation of all main specs on every pull request, and SHALL fail the check when any spec is invalid or is saved outside `openspec/specs/<capability>/spec.md`, where strict validation skips it.

#### Scenario: A pull request breaks a main spec

- **Given** a pull request that removes `## Purpose` from one main spec
- **When** CI runs
- **Then** the `main-specs` job fails and its log names that spec

#### Scenario: A main spec is saved in the wrong place

- **Given** a pull request that adds `openspec/specs/example.md`
- **When** CI runs
- **Then** the `main-specs` job fails and its log names that file

#### Scenario: A pull request changes only Markdown

- **Given** a pull request that changes only Markdown files
- **When** CI runs
- **Then** the `main-specs` job runs and is not skipped

#### Scenario: All main specs are valid in a pull request

- **Given** a pull request in which every main spec is valid
- **When** CI runs
- **Then** the `main-specs` job passes

### Requirement: Main specs describe current behavior only

Main specs SHALL contain only requirements that no later archived change, or later step of the same change, has replaced or removed. They SHALL NOT contain change-delta headers.

#### Scenario: A later change replaced a requirement

- **Given** an archived change added a requirement and a later archived change replaced it
- **When** the main spec is read
- **Then** it contains the later version and not the earlier one

#### Scenario: A change removed a requirement

- **Given** an archived change removed a requirement and no later change added it again
- **When** the main spec is read
- **Then** the requirement is absent

#### Scenario: A later change left a requirement alone

- **Given** an archived change added a requirement, no change has replaced or removed it, and the current code meets it
- **When** the main spec is read
- **Then** the requirement and its scenarios are present

### Requirement: Main spec validation uses least privilege

The `main-specs` job SHALL have only `contents: read` permission, SHALL install an exact OpenSpec CLI version without running install scripts, and SHALL NOT run code from the pull request.

#### Scenario: The job's permissions and install are inspected

- **Given** the workflow file that defines the `main-specs` job
- **When** its permissions and install command are read
- **Then** `contents: read` is the only permission available to the job, the CLI version is exact, and `--ignore-scripts` is set
