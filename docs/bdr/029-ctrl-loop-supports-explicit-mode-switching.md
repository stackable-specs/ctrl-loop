# BDR-029: Ctrl-Loop Supports Explicit Mode Switching

## Status

Proposed

## Behavior

A user can switch the active SDLC mode during a session by submitting a `/ctrl-loop mode <mode-name>` prompt, and the engine updates session state immediately.

## Context

Users need to progress through SDLC phases within a single Claude session without restarting. A standard prompt command provides a visible, auditable mechanism for mode transitions that both the user and observer can track.

## Acceptance Criteria

1. A prompt containing `/ctrl-loop mode planning` causes the active mode to change to "planning".
2. The same pattern works for all supported modes: planning, design, implementation, testing, verification, review, release.
3. After a successful mode switch, the agent receives a confirmation message naming the new mode.
4. An unrecognized mode name in the command does not change the active mode.

## Verification

**Scenario 1 — Mode switch succeeds**
- Given the active mode is "planning"
- When a UserPromptSubmit event containing `/ctrl-loop mode implementation` is submitted
- Then the active mode becomes "implementation" and the response confirms the new mode

**Scenario 2 — All supported modes accepted**
- Given a session starting in "planning" mode
- When `/ctrl-loop mode <name>` is submitted for each of the seven supported modes
- Then each succeeds and the mode updates accordingly

**Scenario 3 — Invalid mode name ignored**
- Given the active mode is "planning"
- When a UserPromptSubmit event with `/ctrl-loop mode unknownmode` is submitted
- Then the active mode remains "planning"
