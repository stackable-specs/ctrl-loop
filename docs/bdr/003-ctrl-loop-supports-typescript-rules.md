# BDR-003: Ctrl-Loop Supports TypeScript Rules

## Status

Proposed

## Behavior

Users define policy rules in TypeScript that are evaluated against incoming events to produce semantic decisions.

## Context

JSON rule formats limit expressiveness. TypeScript rules allow arbitrary logic, async operations, type-safe access to event fields, and integration with any npm library. This is the mechanism that makes Ctrl-Loop a programmable policy engine rather than a static configuration file.

## Acceptance Criteria

1. A rule defined with an event scope, an optional predicate, and a handler is evaluated during policy processing when the event and predicate match.
2. Rules can access typed event fields — tool name, tool input, prompt text, session ID — without casting.
3. A rule that returns a deny decision causes the engine to return a deny result for the matched event.
4. A rule whose predicate does not match produces no effect on the final decision.
5. A rule without a predicate is evaluated for every event matching its event scope.

## Verification

**Scenario 1 — Rule matches and denies**
- Given a rule that denies all Edit tool events
- When an Edit PreToolUse event is submitted
- Then the engine returns a deny decision

**Scenario 2 — Rule does not match**
- Given a rule scoped to Edit tool events
- When a Read tool event is submitted
- Then the rule does not affect the decision

**Scenario 3 — Typed event fields accessible**
- Given a rule that reads `event.tool.input.command` for a Bash event
- When a Bash PreToolUse event is submitted
- Then the rule receives the command string without a type error
