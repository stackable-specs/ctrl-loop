# BDR-028: Release Mode Gates Publication Actions

## Status

Proposed

## Behavior

When release mode is active, build, test, and lint commands are allowed, but publish, push, tag, and deploy commands require user approval or are blocked if prerequisite checks have not passed.

## Context

Release mode is the final gate before publication. Requiring approval for irreversible publication actions and blocking releases when tests haven't passed prevents accidental or premature releases that could affect users or break deployments.

## Acceptance Criteria

1. Build, test, and lint commands are allowed without prompting in release mode.
2. `git push`, `git tag`, and package publish commands require user approval.
3. A publish or push command is denied if the session state shows tests have not passed.
4. A publish command is denied if the worktree is dirty (uncommitted changes are present).

## Verification

**Scenario 1 — Build allowed without prompt**
- Given release mode is active
- When a Bash event running a build command is submitted
- Then the adapter returns an allow decision

**Scenario 2 — Push requires approval**
- Given release mode is active and tests have passed
- When a Bash event running `git push` is submitted
- Then the adapter returns an ask decision requiring user approval

**Scenario 3 — Publish blocked when tests not passed**
- Given release mode is active and no test command has been run this session
- When a Bash event running a package publish command is submitted
- Then the adapter returns a deny decision stating tests must pass first

**Scenario 4 — Publish blocked with dirty worktree**
- Given release mode is active and the worktree has uncommitted changes
- When a Bash event running a publish command is submitted
- Then the adapter returns a deny decision stating the worktree is dirty
