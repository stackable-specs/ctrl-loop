# BDR-034: Ctrl-Loop Evaluates Final Assistant Message on Stop

## Status

Proposed

## Behavior

When the agent stops after editing code, the engine checks whether the final assistant message mentions the test outcome, and blocks completion if it does not.

## Context

Claude frequently claims success without stating whether tests ran. The Stop event includes the last assistant message, which allows Ctrl-Loop to verify the claim before accepting completion. This ensures the final answer is accurate and not an unsupported assertion.

## Acceptance Criteria

1. If code was edited and the final assistant message does not mention test status, the stop is blocked.
2. The block reason states that the final answer must include test status.
3. If the final message references test results (ran, passed, failed, not run), the stop is not blocked by this rule.
4. This check applies only when code was edited during the session.

## Verification

**Scenario 1 — Stop blocked without test mention**
- Given code was edited during the session
- And the Stop event's last assistant message does not mention tests
- When the Stop event is submitted
- Then the adapter exits with the policy-block exit code and stderr states the final answer must reference test status

**Scenario 2 — Stop allowed with test mention**
- Given code was edited during the session
- And the Stop event's last assistant message states that tests passed
- When the Stop event is submitted
- Then this rule does not block the stop

**Scenario 3 — Rule inactive when no edits**
- Given no code was edited during the session
- When a Stop event is submitted without a test mention in the final message
- Then this rule does not block the stop
