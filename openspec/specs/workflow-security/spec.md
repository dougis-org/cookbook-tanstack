# workflow-security Specification

## Purpose

Define shell-injection prevention and secure environment-variable passing for GitHub context values in `.github/workflows/build-and-test.yml`, specifically the automated lockfile update push step.

## Requirements

### Requirement: Secure context passing to shell

The system SHALL use environment variables to pass GitHub context data to shell scripts within `run` steps to prevent shell injection.

#### Scenario: Branch name with shell characters

- **Given** A pull request is opened with a branch name like `feature";rm -rf /;"`
- **When** The `build-and-test.yml` workflow runs and reaches the `Commit updated lock file` step
- **Then** The branch name is treated as a literal string value by the shell and does not execute any injected commands

### Requirement: Lockfile update push

The system SHALL push lockfile updates using securely passed environment variables for the target branch and lease SHA.

#### Scenario: Successful lockfile push

- **Given** A pull request from the same repository has an outdated `package-lock.json`
- **When** The `Commit updated lock file` step runs
- **Then** It successfully executes `git push` using the `$HEAD_REF` and `$HEAD_SHA` environment variables
- **And** The PR branch is updated with the new lockfile

### Requirement: Security

Workflow `run` steps SHALL pass untrusted GitHub context values such as branch names via environment variables rather than inline `${{ ... }}` interpolation so shell metacharacters are never evaluated.

#### Scenario: Prevention of command execution via branch name

- **Given** A branch name containing a subshell expression like `$(whoami)`
- **When** The workflow runs and uses this value in a `run` step via an environment variable
- **Then** The shell does not evaluate the subshell expression and treats it as a literal string
