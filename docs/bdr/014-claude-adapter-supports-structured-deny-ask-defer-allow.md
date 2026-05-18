# BDR-014: Claude Adapter Supports Structured Deny, Ask, Defer, Allow

## Status

Proposed

## Behavior

The Claude adapter maps all four decision types — deny, ask, defer, allow — to their corresponding `permissionDecision` values in `hookSpecificOutput`.

## Context

Claude Code supports four structured permission decision values. Using the correct value for each semantic decision ensures Claude responds appropriately: denying outright, pausing to ask the user, deferring to an external approval, or allowing the action.

## Acceptance Criteria

1. A deny decision produces `permissionDecision: "deny"` and a non-empty `permissionDecisionReason`.
2. An ask decision produces `permissionDecision: "ask"` and a non-empty `permissionDecisionReason`.
3. A defer decision produces `permissionDecision: "defer"` and a non-empty `permissionDecisionReason`.
4. An allow decision produces `permissionDecision: "allow"`.
5. All four decision types exit with code 0 when using structured output.

## Verification

**Scenario 1 — All four decisions emit correct structured output**
- Given rules returning deny, ask, defer, and allow respectively for four separate events
- When each event is processed
- Then each produces stdout JSON with the correct `permissionDecision` value and exits with 0

**Scenario 2 — Deny and ask include reason**
- Given a deny decision with the reason "Blocked in planning mode"
- When the event is processed
- Then stdout contains `permissionDecisionReason` with the value "Blocked in planning mode"

**Scenario 3 — Allow has no reason field**
- Given an allow decision with no reason
- When the event is processed
- Then stdout does not include `permissionDecisionReason`
