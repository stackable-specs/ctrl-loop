# BDR-026: Verification Mode Prevents Continued Implementation

## Status

Proposed

## Behavior

When verification mode is active, all file writes and implementation source reads are blocked, limiting the agent to verification commands, documentation reads, and git diagnostics.

## Context

Verification mode ensures the agent is checking outcomes rather than continuing to implement. Without this constraint, agents tend to keep fixing things when they should be verifying completed work — defeating the purpose of a separate verification phase.

## Acceptance Criteria

1. All write events (Edit, Write, MultiEdit) are denied when verification mode is active.
2. Source reads outside allowed documentation paths are denied.
3. Approved verification commands (test runs, git diff, git status, lint, typecheck) are allowed.
4. The deny reason references verification mode.

## Verification

**Scenario 1 — Write denied in verification mode**
- Given verification mode is active
- When any Write, Edit, or MultiEdit event is submitted
- Then the adapter returns a deny decision

**Scenario 2 — Source read denied**
- Given verification mode is active
- When a Read event for a source file outside the allowed documentation paths is submitted
- Then the adapter returns a deny decision

**Scenario 3 — Test command allowed**
- Given verification mode is active
- When a Bash event running a test command is submitted
- Then the adapter returns an allow decision

**Scenario 4 — Documentation read allowed**
- Given verification mode is active
- When a Read event for a BDR or README file is submitted
- Then the adapter returns an allow decision
