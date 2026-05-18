# BDR-038: Ctrl-Loop Handles Large Tool Responses Safely

## Status

Proposed

## Behavior

Tool responses that exceed the configured maximum field length are truncated before being stored in session state or written to logs.

## Context

WebFetch and Bash commands can return very large responses. Real captured event logs include WebFetch responses with very large tool outputs. Storing or logging them in full would exhaust disk space and make logs unusable. Truncation preserves enough context for debugging without unbounded growth.

## Acceptance Criteria

1. A PostToolUse event with a response exceeding the configured maximum length has its response field truncated in session state and logs.
2. Truncated fields include a visible marker indicating truncation occurred.
3. The truncation threshold is configurable.
4. Truncation does not affect rule evaluation that occurs before state storage.

## Verification

**Scenario 1 — Large response truncated in log**
- Given a PostToolUse event with a response exceeding the configured maximum field length
- When the event is processed and logged
- Then the log entry contains at most the configured number of characters plus a truncation marker

**Scenario 2 — Truncation threshold configurable**
- Given a maximum field length configured to 500 characters
- When a PostToolUse event with a 1,000-character response is processed
- Then the stored response is at most 500 characters plus the truncation marker

**Scenario 3 — Truncation marker present**
- Given a response that is truncated
- When the log entry is inspected
- Then a visible indicator such as `[truncated]` or similar is present at the truncation point
