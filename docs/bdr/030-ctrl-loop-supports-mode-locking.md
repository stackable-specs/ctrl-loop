# BDR-030: Ctrl-Loop Supports Mode Locking

## Status

Proposed

## Behavior

A user can lock the active mode so that prompt-based mode switch commands are denied until the lock is explicitly removed.

## Context

During critical phases such as testing, verification, or release, an agent might attempt to switch modes to bypass safety constraints. Locking the mode prevents the agent from switching without explicit user intervention, preserving the integrity of the phase.

## Acceptance Criteria

1. After a `/ctrl-loop mode lock` command, subsequent `/ctrl-loop mode <name>` commands are denied with a message indicating the mode is locked.
2. After a `/ctrl-loop mode unlock` command, mode switching resumes normally.
3. The lock state persists across events within the same session.
4. A lock denial does not affect the active mode; it remains unchanged.

## Verification

**Scenario 1 — Mode switch denied when locked**
- Given the mode is locked
- When a UserPromptSubmit event containing `/ctrl-loop mode planning` is submitted
- Then the mode does not change and the agent receives a message indicating the mode is locked

**Scenario 2 — Mode switch succeeds after unlock**
- Given the mode is locked
- When `/ctrl-loop mode unlock` is submitted followed by `/ctrl-loop mode planning`
- Then the mode changes to "planning"

**Scenario 3 — Lock state persists across events**
- Given the mode is locked during a UserPromptSubmit event
- When a subsequent PreToolUse event attempts a mode change through a rule
- Then the lock is still in effect
