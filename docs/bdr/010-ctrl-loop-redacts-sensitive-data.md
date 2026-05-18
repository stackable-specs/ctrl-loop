# BDR-010: Ctrl-Loop Redacts Sensitive Data

## Status

Proposed

## Behavior

Before logging or injecting context into the agent, the engine redacts secrets, tokens, API keys, and other sensitive patterns from event payloads and rule outputs.

## Context

Hook events may contain tool inputs or outputs with credentials — for example, environment variable assignments, `.env` file contents, or WebFetch responses containing API keys. Logging or forwarding these to Claude or to log files would leak secrets.

## Acceptance Criteria

1. Strings matching configured secret patterns (API keys, tokens, private key material) are replaced before being written to logs.
2. Redacted content is not present in log entries or in context injected into the agent.
3. Large tool responses are truncated before logging to prevent unbounded log growth.
4. The original event data used for rule evaluation is not altered by redaction; only log and context output is sanitized.

## Verification

**Scenario 1 — API key redacted in log**
- Given an event whose tool input contains a string matching the API key pattern
- When the event is processed and logged
- Then the log entry does not contain the raw key value

**Scenario 2 — Large response truncated in log**
- Given a PostToolUse event whose tool response exceeds the configured maximum field length
- When the event is processed and logged
- Then the log entry contains a truncated version of the response

**Scenario 3 — Rule evaluation uses unredacted data**
- Given an event with a credential string that would be redacted in logs
- When a rule reads that field during evaluation
- Then the rule receives the original unredacted value
