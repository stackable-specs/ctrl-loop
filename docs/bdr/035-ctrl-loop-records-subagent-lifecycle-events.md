# BDR-035: Ctrl-Loop Records Subagent Lifecycle Events

## Status

Proposed

## Behavior

When a subagent starts or stops, the engine records the event in session state, preserving the agent ID, type, and transcript path.

## Context

Complex tasks involve multiple subagents. Tracking their lifecycle allows rules to understand the delegation history, scope policies to subagent vs. primary agent contexts, and audit which agents were active during a session. Real captured event logs confirm that SubagentStart and SubagentStop events carry agent_id, agent_type, and agent_transcript_path fields.

## Acceptance Criteria

1. A SubagentStart event adds an entry to the subagents state list with the event name, agent ID, agent type, transcript path, and timestamp.
2. A SubagentStop event adds a corresponding entry.
3. The subagent event history is accessible to rules during subsequent event processing.
4. Missing fields (agent ID, type, transcript) are handled without error.

## Verification

**Scenario 1 — SubagentStart recorded**
- Given a SubagentStart event with agent_id and agent_type fields
- When the engine processes the event
- Then the subagents state list contains an entry with the event name and agent details

**Scenario 2 — SubagentStop recorded**
- Given a SubagentStop event following a previous SubagentStart
- When the engine processes the event
- Then the subagents state list contains a stop entry

**Scenario 3 — Missing subagent fields handled**
- Given a SubagentStart event without an agent_id field
- When the engine processes the event
- Then no error is thrown and the entry is added with the fields that are available
