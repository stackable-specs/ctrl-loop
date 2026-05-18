# BDR-019: Claude Adapter Handles Unknown Claude Events Safely

## Status

Proposed

## Behavior

When the Claude adapter receives an event type it does not recognize, it processes the event without error and returns a noop decision.

## Context

Claude Code may introduce new event types before Ctrl-Loop supports them. Crashing on unknown events would break hook integrations on every Claude update that adds a new lifecycle event. Safe handling ensures backward compatibility.

## Acceptance Criteria

1. An event with an unrecognized hook_event_name value is processed without throwing.
2. An unknown event produces a noop decision and exit code 0.
3. The unrecognized event's raw payload is preserved in the normalized event so rules can inspect it if needed.

## Verification

**Scenario 1 — Unknown event processed safely**
- Given an event JSON with a hook_event_name value the adapter does not recognize
- When the adapter processes it
- Then stdout is empty, the process exits with 0, and no error is thrown

**Scenario 2 — Raw payload preserved for unknown event**
- Given an unknown event with custom fields in the payload
- When the adapter normalizes it
- Then the raw payload is accessible and contains the original fields
