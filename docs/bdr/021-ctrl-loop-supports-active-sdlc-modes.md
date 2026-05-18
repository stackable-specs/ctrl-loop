# BDR-021: Ctrl-Loop Supports Active SDLC Modes

## Status

Proposed

## Behavior

The policy engine evaluates events in the context of an active SDLC mode, which determines which mode-scoped rules apply.

## Context

Different phases of development require different agent behavior. Modes allow users to configure separate rule profiles for planning, design, implementation, testing, verification, review, and release without switching policy files or restarting sessions.

## Acceptance Criteria

1. Rules scoped to a specific mode are evaluated only when that mode is active.
2. Rules without a mode scope are evaluated regardless of the active mode.
3. The active mode is readable from session state during rule evaluation.
4. Each mode has a unique identifier and a description visible in explain output.

## Verification

**Scenario 1 — Mode-scoped rule skipped in wrong mode**
- Given a rule scoped to "testing" mode and the active mode is "planning"
- When a matching event is submitted
- Then the mode-scoped rule is not applied and does not affect the decision

**Scenario 2 — Mode-scoped rule applied in correct mode**
- Given a rule scoped to "testing" mode and the active mode is "testing"
- When a matching event is submitted
- Then the rule is evaluated and its decision is returned

**Scenario 3 — Global rule always applied**
- Given a rule with no mode scope and the active mode is "release"
- When a matching event is submitted
- Then the rule is evaluated regardless of mode
