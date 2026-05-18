# BDR-012: Claude Adapter Normalizes Claude Hook Events

## Status

Proposed

## Behavior

The Claude adapter converts raw Claude Code hook JSON into normalized Ctrl-Loop events before passing them to the policy engine.

## Context

Claude Code hook events have a specific JSON shape that differs from Ctrl-Loop's internal event model. Normalization isolates the policy engine from changes in the Claude hook schema, making rules portable to other runtimes.

## Acceptance Criteria

1. A PreToolUse hook event is normalized into a tool event with phase "pre" and typed tool name and input fields.
2. A UserPromptSubmit hook event is normalized with the prompt text accessible as a string.
3. A Stop hook event is normalized with the last assistant message field preserved when present.
4. The original raw payload is preserved in the normalized event.
5. Unknown event types are normalized without throwing; the result has the raw payload preserved.

## Verification

**Scenario 1 — PreToolUse normalized**
- Given a raw Claude PreToolUse event with tool_name and tool_input fields
- When the adapter normalizes it
- Then the result has kind "tool", phase "pre", and the tool name and input populated

**Scenario 2 — Stop event preserves last message**
- Given a raw Claude Stop event with a last_assistant_message field
- When the adapter normalizes it
- Then the last assistant message is accessible in the normalized event

**Scenario 3 — Unknown event normalized safely**
- Given a raw event with an unrecognized hook_event_name
- When the adapter normalizes it
- Then no error is thrown and the raw payload is preserved in the result
