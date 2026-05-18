# BDR-043: Ctrl-Loop Supports Fixture-Based Policy Tests

## Status

Proposed

## Behavior

Policy rules can be tested against captured event fixtures without running Claude Code, using a process method that accepts event objects and returns decisions.

## Context

Hook policies are difficult to test if they require a live Claude session. Fixture-based testing allows engineers to verify policy behavior in a standard test runner using real captured event payloads as inputs. Real logs should become test fixtures to ensure policy decisions match expected behavior on production-representative events.

## Acceptance Criteria

1. The engine exposes a method that accepts a normalized event and returns a decision (synchronously or as a promise).
2. A fixture event submitted through this method produces the same decision it would in a live session.
3. Test fixtures can be real captured event payloads.
4. Tests can assert on the decision kind and reason without requiring a Claude Code session or process invocation.

## Verification

**Scenario 1 — Fixture test produces expected decision**
- Given a captured PreToolUse fixture for a test file Edit event with mode set to "testing"
- When the engine processes the fixture
- Then the result has decision kind "ask"

**Scenario 2 — Test asserts on reason**
- Given a deny rule with a specific reason string and a matching fixture event
- When the fixture is submitted to the engine
- Then the result contains the exact reason string from the rule

**Scenario 3 — Real captured payloads accepted**
- Given a raw JSON event captured from a live Claude session
- When it is normalized and submitted to the engine
- Then the engine produces a valid decision without error
