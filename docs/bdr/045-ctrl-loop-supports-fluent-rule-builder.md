# BDR-045: Ctrl-Loop Supports Fluent Rule Builder

## Status

Proposed

## Behavior

Users define rules through a chainable builder API that compiles into a `RuleDefinition` compatible with the engine, with built-in filters for event kind, tool name, active SDLC mode, and custom predicates.

## Context

The raw `RuleDefinition` interface requires users to write imperative guard clauses for every filter they need — checking the event kind, testing the tool name, comparing the session mode. This is repetitive and obscures the intent of the rule. A fluent builder makes common filter patterns declarative, so the structure of the rule reflects the policy rather than the guard logic. The builder compiles to the same `RuleDefinition` type the engine already consumes, so no engine changes are required.

## Acceptance Criteria

1. Calling `rule(id)` returns a builder whose `.then(handler)` method produces a `RuleDefinition` accepted by the engine.
2. `.on(...eventKinds)` scopes the rule to one or more event kinds; events not in the list produce no decision.
3. `.tool(...names)` and `.tools(...names)` filter by tool name; events whose tool name is not in the list produce no decision.
4. `.mode(...modes)` filters by the session's active SDLC mode; events where the session mode is not in the list produce no decision.
5. `.when(predicate)` adds a custom boolean predicate; if the predicate returns false the rule produces no decision.
6. Multiple `.when()` calls accumulate; all predicates must pass for the handler to be invoked.
7. `.description(text)`, `.timeout(ms)`, and `.onTimeout(policy)` are passed through to the `RuleDefinition` unchanged.
8. The handler receives decision factory functions (`deny`, `ask`, `defer`, `block`, `allow`, `context`, `modifyInput`, `noop`) rather than constructing decision objects directly.
9. `allow(context(...lines))` produces an allow decision with the provided lines attached as additional context.
10. Chaining methods accumulate; calling `.tool("Edit").tools("Write")` is equivalent to `.tools("Edit", "Write")`.

## Verification

**Scenario 1 — Handler is invoked when all filters match**
- Given a rule scoped to `PreToolUse` / `Bash` tool / `implementation` mode
- When a `PreToolUse` event for `Bash` arrives and the session mode is `implementation`
- Then the handler is invoked and its decision is returned

**Scenario 2 — Event kind filter skips non-matching events**
- Given a rule scoped to `Stop` events
- When a `PreToolUse` event is processed
- Then the rule produces no decision

**Scenario 3 — Tool filter skips non-matching tools**
- Given a rule that filters to `Edit` tool
- When a `Bash` PreToolUse event is processed
- Then the rule produces no decision

**Scenario 4 — Mode filter skips when session mode does not match**
- Given a rule scoped to `testing` mode
- When an event is processed while the session mode is `implementation`
- Then the rule produces no decision

**Scenario 5 — Mode filter skips when no mode is active**
- Given a rule scoped to `testing` mode
- When an event is processed while the session has no active mode
- Then the rule produces no decision

**Scenario 6 — Custom predicate blocks handler**
- Given a rule with a `.when()` predicate that returns false
- When a matching event is processed
- Then the rule produces no decision

**Scenario 7 — All predicates must pass**
- Given a rule with two `.when()` predicates where the second returns false
- When a matching event is processed
- Then the rule produces no decision regardless of the first predicate

**Scenario 8 — allow(context(...)) attaches additional context**
- Given a rule whose handler calls `allow(context("Line A.", "Line B."))`
- When the rule is evaluated
- Then the resulting decision has kind `allow` and carries the lines as additional context
