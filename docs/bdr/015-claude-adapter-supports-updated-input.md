# BDR-015: Claude Adapter Supports updatedInput

## Status

Proposed

## Behavior

When a rule returns an allow decision with a modified tool input, the Claude adapter emits the updated input in `hookSpecificOutput.updatedInput` so Claude uses the modified values for the tool call.

## Context

Rules may need to safely modify tool inputs before execution — adding timeouts, injecting environment variables, normalizing paths, or enabling dry-run behavior. This is preferable to blocking the tool entirely when the intent is to allow the action with safer parameters.

## Acceptance Criteria

1. An allow decision with `updatedInput` causes the adapter to emit `hookSpecificOutput.updatedInput` containing the specified fields.
2. The adapter exits with code 0 when emitting `updatedInput`.
3. An allow decision without `updatedInput` does not include an `updatedInput` key in the output.
4. Both `updatedInput` and `additionalContext` can be emitted together in a single allow response.

## Verification

**Scenario 1 — Modified input emitted**
- Given a rule that returns allow with `updatedInput` specifying a command and timeout
- When a Bash PreToolUse event is processed
- Then stdout contains `hookSpecificOutput.updatedInput` with the specified fields and exits with 0

**Scenario 2 — Unmodified allow has no updatedInput**
- Given a rule that returns allow without updatedInput
- When an event is processed
- Then stdout does not contain an `updatedInput` key in the output

**Scenario 3 — updatedInput and additionalContext combined**
- Given a rule that returns allow with both updatedInput and additionalContext
- When the event is processed
- Then stdout contains both fields in the hookSpecificOutput
