# openspec-shared-tooling Specification

## Purpose

Keep the OpenSpec files copied from `openspec-shared` in step with the pinned version, readable by every agent, and safe to reinstall without losing local files.

## Requirements

### Requirement: Copied files match the pinned version

The files copied from `openspec-shared` SHALL match the version pinned by the `.github/openspec-shared` submodule.

#### Scenario: Reinstall changes nothing

- **Given** a clean checkout with the submodule initialized
- **When** the `openspec-shared` install script runs
- **Then** `git status` shows no changed files

### Requirement: Copied skills have valid metadata

Every copied `SKILL.md` SHALL start with metadata that parses as YAML and contains `name` and `description`.

#### Scenario: Description contains a colon

- **Given** the `pr-reviewer` skill, whose description contains a colon followed by a space
- **When** its metadata is parsed as YAML
- **Then** parsing succeeds and returns the full description

### Requirement: Installs keep local files

An install SHALL remove only entries listed in `openspec/.openspec-shared-manifest` or retired by `openspec-shared`, and SHALL keep every other file in the managed directories.

#### Scenario: Local skill survives an install

- **Given** a skill directory that is not listed in the manifest
- **When** the install script runs
- **Then** the directory and its contents are unchanged

### Requirement: References to shared tooling resolve

Files in `.github/agents/` SHALL NOT reference a prompt file that does not exist in `.github/prompts/`.

#### Scenario: Agent files name only existing prompts

- **Given** every `*.prompt.md` name mentioned under `.github/agents/`
- **When** each name is looked up in `.github/prompts/`
- **Then** every one exists
