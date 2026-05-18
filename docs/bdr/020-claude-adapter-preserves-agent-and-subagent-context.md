# BDR-020: Claude Adapter Preserves Agent and Subagent Context

## Status

Proposed

## Behavior

When events include agent or subagent context, the adapter preserves those fields in the normalized event so policy rules can scope behavior to subagents versus the primary agent.

## Context

Claude Code fires events from both the primary agent and spawned subagents. Real captured event logs include agent_id, agent_type, and agent_transcript_path fields. Rules may need to apply different policies to subagents — for example, restricting them to read-only operations.

## Acceptance Criteria

1. A PreToolUse event from a subagent is normalized with a flag indicating it is from a subagent set to true.
2. The agent ID, agent type, and transcript path are preserved in the normalized event when present in the raw payload.
3. A rule can condition its behavior on whether the event originated from a subagent.
4. Events without agent context are normalized without error and the subagent flag defaults to false.

## Verification

**Scenario 1 — Subagent context preserved**
- Given a PreToolUse event with agent_id, agent_type, and a subagent indicator set in the raw payload
- When the adapter normalizes it
- Then the normalized event has the subagent flag set to true and the agent fields populated

**Scenario 2 — Primary agent event normalized without error**
- Given a PreToolUse event with no agent context fields in the raw payload
- When the adapter normalizes it
- Then the subagent flag defaults to false and no error is thrown

**Scenario 3 — Rule can read subagent flag**
- Given a rule that checks whether an event is from a subagent
- When a subagent PreToolUse event is submitted
- Then the rule reads the subagent indicator as true
