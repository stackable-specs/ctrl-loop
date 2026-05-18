# BDR-016: Claude Adapter Supports additionalContext

## Status

Proposed

## Behavior

When a rule returns an allow decision with additional context strings, the Claude adapter emits them as a single string in `hookSpecificOutput.additionalContext` for Claude to use when reasoning.

## Context

Rules may need to inject mode-specific instructions or dynamic guidance into the agent's reasoning without blocking the action. This is the primary mechanism for just-in-time behavioral guidance — telling Claude what mode it is in, what constraints apply, or what to do next.

## Acceptance Criteria

1. An allow decision with one or more context strings causes the adapter to emit `hookSpecificOutput.additionalContext` as a single string.
2. Multiple context strings are joined with double newlines in the emitted output.
3. The adapter exits with code 0 when emitting `additionalContext`.
4. An allow decision without context does not include an `additionalContext` key in the output.

## Verification

**Scenario 1 — Context injected**
- Given a rule that returns allow with two context strings: "You are in testing mode." and "Treat tests as the contract."
- When an event is processed
- Then stdout contains `hookSpecificOutput.additionalContext` joining both strings with `\n\n`

**Scenario 2 — No context when absent**
- Given a rule that returns allow with no additionalContext
- When an event is processed
- Then stdout does not contain an `additionalContext` key in the output
