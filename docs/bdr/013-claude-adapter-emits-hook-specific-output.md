# BDR-013: Claude Adapter Emits hookSpecificOutput

## Status

Proposed

## Behavior

The Claude adapter converts Ctrl-Loop semantic decisions into valid `hookSpecificOutput` JSON written to stdout, using structured output as the primary communication channel.

## Context

Claude Code supports structured hook output via `hookSpecificOutput` JSON on stdout. Using structured output allows Claude to make nuanced decisions based on `permissionDecision` values rather than relying solely on exit codes. Rules should not build Claude JSON — the adapter owns that translation.

## Acceptance Criteria

1. An allow decision results in `hookSpecificOutput` with `permissionDecision: "allow"` written to stdout.
2. A deny decision results in `hookSpecificOutput` with `permissionDecision: "deny"` written to stdout.
3. An ask decision results in `hookSpecificOutput` with `permissionDecision: "ask"` written to stdout.
4. A noop decision results in empty stdout and exit code 0.
5. The `hookEventName` field in `hookSpecificOutput` matches the name of the processed event.

## Verification

**Scenario 1 — Allow emitted as hookSpecificOutput**
- Given a rule that returns allow for a PreToolUse event
- When the event is processed
- Then stdout contains JSON with `hookSpecificOutput.permissionDecision` set to "allow" and the process exits with 0

**Scenario 2 — Deny emitted as hookSpecificOutput**
- Given a rule that returns deny with a reason
- When a PreToolUse event is processed
- Then stdout contains JSON with `hookSpecificOutput.permissionDecision` set to "deny" and a non-empty `permissionDecisionReason`

**Scenario 3 — Noop produces empty stdout**
- Given no rules match the event
- When the event is processed
- Then stdout is empty and the process exits with 0
