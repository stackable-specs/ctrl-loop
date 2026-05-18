# BDR-007: Ctrl-Loop Supports Session State Across Events

## Status

Proposed

## Behavior

The policy engine maintains mutable session state that persists across multiple events within a session and is accessible to rules.

## Context

Meaningful SDLC policies require memory: whether tests have run, which files have been edited, the active mode. Without session state, every event is evaluated in isolation and rules cannot enforce completion criteria or cross-event policies.

## Acceptance Criteria

1. A value written to session state in one event's rule handler is readable by a rule handling a later event in the same session.
2. Rules can read, write, merge, and append to named state keys.
3. State from one session is not visible to a different session.
4. Session state persists without requiring the rule author to manage storage directly.

## Verification

**Scenario 1 — State persists across events**
- Given a rule that writes a value to session state on PostToolUse
- When a subsequent Stop event is processed by a rule that reads that same key
- Then the rule reads the value written by the earlier rule

**Scenario 2 — State is session-scoped**
- Given state written during session A
- When a rule runs during session B with a different session ID
- Then the state from session A is not present

**Scenario 3 — Append accumulates values**
- Given a rule that appends file paths to a state list on each PostToolUse
- When three PostToolUse events are processed in the same session
- Then the state list contains all three file paths
