# BDR-011: Claude Adapter Reads Hook JSON from stdin

## Status

Proposed

## Behavior

The Claude adapter reads Claude Code hook event JSON from stdin and passes it to the policy engine for evaluation.

## Context

Claude Code invokes hook commands by writing JSON to their stdin. The adapter is the entry point that bridges the Claude runtime to the Ctrl-Loop engine. It must handle all valid Claude hook payloads and fail predictably on malformed input.

## Acceptance Criteria

1. When invoked as a command, the adapter reads a complete JSON object from stdin.
2. Valid hook JSON is parsed and passed to the policy engine for evaluation.
3. Malformed or empty stdin causes the adapter to exit with the configured runtime-error exit code, not the policy-block exit code.
4. The adapter does not require command-line arguments to function.

## Verification

**Scenario 1 — Valid hook JSON processed**
- Given the adapter is invoked with valid PreToolUse JSON on stdin
- When the adapter reads stdin
- Then the event is evaluated and a decision is returned via stdout and exit code

**Scenario 2 — Malformed stdin handled**
- Given the adapter is invoked with invalid JSON on stdin
- When the adapter reads stdin
- Then the adapter exits with the runtime-error exit code and no policy decision is emitted

**Scenario 3 — Empty stdin handled**
- Given the adapter is invoked with no input on stdin
- When the adapter reads stdin
- Then the adapter exits with the runtime-error exit code without crashing
