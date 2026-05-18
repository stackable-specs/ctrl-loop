# BDR-022: Planning Mode Blocks Implementation

## Status

Proposed

## Behavior

When planning mode is active, the agent can read documentation and perform orientation tasks, but file writes and mutating shell commands are blocked.

## Context

Planning mode is for understanding the task, inspecting docs, and producing a plan before any implementation begins. Premature writes in planning mode indicate the agent is skipping the planning step and attempting to implement without agreement on approach.

## Acceptance Criteria

1. Write, Edit, and MultiEdit tool events are denied when planning mode is active.
2. Read operations on documentation files (README, docs, BDRs, ADRs, package manifests) are allowed.
3. Mutating shell commands (package installs, destructive file operations, git mutations) are denied.
4. Non-mutating shell commands (git status, git diff, diagnostic reads) are allowed.

## Verification

**Scenario 1 — Write denied in planning mode**
- Given planning mode is active
- When an Edit event for any source file is submitted
- Then the adapter returns a deny decision

**Scenario 2 — Documentation read allowed**
- Given planning mode is active
- When a Read event for README.md is submitted
- Then the adapter returns an allow decision

**Scenario 3 — git status allowed**
- Given planning mode is active
- When a Bash event running `git status` is submitted
- Then the adapter returns an allow decision

**Scenario 4 — Package install denied**
- Given planning mode is active
- When a Bash event running `pnpm add some-package` is submitted
- Then the adapter returns a deny decision
