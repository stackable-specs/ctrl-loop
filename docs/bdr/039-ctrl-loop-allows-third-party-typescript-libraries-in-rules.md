# BDR-039: Ctrl-Loop Allows Third-Party TypeScript Libraries in Rules

## Status

Proposed

## Behavior

Rule handlers can import and use any TypeScript library available in the project's dependencies without restriction from the engine.

## Context

Real-world policies require external integrations: OpenAI-based classifiers, GitHub API clients, schema validation libraries, error tracking SDKs, or project management clients. Restricting rules to built-in APIs would severely limit policy expressiveness and force users to duplicate integration code outside the policy engine.

## Acceptance Criteria

1. A rule that imports and calls a third-party library function executes without restriction from the engine itself.
2. A rule using an async third-party API call returns a valid decision after the call resolves.
3. An error thrown by a third-party library is handled according to the rule's configured error policy, not propagated as an engine crash.

## Verification

**Scenario 1 — Third-party library used in rule**
- Given a rule that calls an async third-party API and returns a deny decision based on the result
- When a matching event is submitted
- Then the deny decision is returned and the third-party call executes without engine interference

**Scenario 2 — Third-party error handled gracefully**
- Given a rule that calls a third-party API that throws an error
- When the event is submitted
- Then the error is handled by the configured failure policy without crashing the engine
