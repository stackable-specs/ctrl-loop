# BDR-027: Review Mode Allows Inspection but Blocks Mutation

## Status

Proposed

## Behavior

When review mode is active, the agent can read source files, run diagnostics, and produce review feedback, but cannot write files or run commits, pushes, or deploys.

## Context

Review mode is for inspecting and critiquing changes. An agent in review mode that can write files could silently modify what it is reviewing, undermining the review's integrity. The agent must remain a read-only observer.

## Acceptance Criteria

1. Read operations on source files and test files are allowed in review mode.
2. All write events (Edit, Write, MultiEdit) are denied in review mode.
3. Diagnostic commands (test runs, lint, typecheck, git diff, git show) are allowed.
4. Commit, push, and deploy commands are denied.

## Verification

**Scenario 1 — Source read allowed**
- Given review mode is active
- When a Read event for a source file is submitted
- Then the adapter returns an allow decision

**Scenario 2 — Write denied**
- Given review mode is active
- When an Edit event is submitted
- Then the adapter returns a deny decision

**Scenario 3 — Diagnostic command allowed**
- Given review mode is active
- When a Bash event running `pnpm test` or `pnpm lint` is submitted
- Then the adapter returns an allow decision

**Scenario 4 — git commit denied**
- Given review mode is active
- When a Bash event running `git commit` is submitted
- Then the adapter returns a deny decision
