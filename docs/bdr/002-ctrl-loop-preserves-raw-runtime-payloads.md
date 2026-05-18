# BDR-002: Ctrl-Loop Preserves Raw Runtime Payloads

## Status

Proposed

## Behavior

The policy engine retains the original event payload alongside normalized typed fields for every event it processes.

## Context

Normalized fields provide convenience, but the raw payload is authoritative. Rules may need access to fields that are not yet in the normalized type — for example, future Claude event extensions or runtime-specific metadata not covered by the current schema.

## Acceptance Criteria

1. Every event accessible within a rule includes a `raw` field containing the original unparsed payload.
2. The raw field is never modified or filtered by the normalization step.
3. Rules can read from the raw payload without error.
4. The presence of the raw field does not depend on the event type.

## Verification

**Scenario 1 — Raw payload accessible in rule**
- Given an event with extra fields not present in the normalized type
- When a rule accesses the raw payload
- Then the full original payload is present and the extra fields are readable

**Scenario 2 — Raw payload unmodified**
- Given a raw event payload with specific field values
- When the engine normalizes the event
- Then the raw field contains the same values as the original input with no fields removed or altered
