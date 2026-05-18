# BDR-005: Ctrl-Loop Resolves Conflicting Decisions by Precedence

## Status

Proposed

## Behavior

When multiple rules match the same event and return different decisions, the engine resolves the conflict using a defined precedence order.

## Context

Rules are composed independently and may conflict. Without a deterministic resolution strategy, conflicting rules would produce undefined behavior. The default precedence is: deny > ask > defer > block > modifyInput > context > allow > noop.

## Acceptance Criteria

1. When both a deny rule and an allow rule match the same event, the engine returns a deny decision.
2. When both an ask rule and an allow rule match, the engine returns an ask decision.
3. The precedence order is configurable; the default is deny > ask > defer > block > modifyInput > context > allow > noop.
4. The engine does not return an error when rules conflict; it resolves them silently by precedence.

## Verification

**Scenario 1 — deny wins over allow**
- Given one rule that allows all Edit events and one rule that denies Edit events to a specific path
- When an Edit event matching the specific path is submitted
- Then the engine returns a deny decision

**Scenario 2 — ask wins over allow**
- Given one rule that allows all Bash events and one rule that asks for Bash events matching a test command
- When a Bash event matching a test command is submitted
- Then the engine returns an ask decision

**Scenario 3 — deny wins over ask**
- Given one rule that asks and one rule that denies for the same event
- When the event is submitted
- Then the engine returns a deny decision
