# BDR-033: Ctrl-Loop Enforces Stop Completion Criteria

## Status

Proposed

## Behavior

When the agent signals completion, the engine checks session state for completion criteria and blocks the stop if code was edited but tests have not been run.

## Context

Agents frequently stop before running tests after editing code. The Stop hook is the last enforcement point before the session ends. Without this check, agents can report completion without verifying their changes work.

## Acceptance Criteria

1. If code was edited in the session and tests have not been run, the Stop event is blocked.
2. The block reason states that code was edited and tests must run before stopping.
3. The block uses the policy-block exit code (default 2) so the agent cannot proceed.
4. If tests have been run during the session (regardless of whether they passed), the Stop event is not blocked by this rule.

## Verification

**Scenario 1 — Stop blocked after edit without tests**
- Given code was edited during the session and no test command was run
- When a Stop event is submitted
- Then the adapter exits with the policy-block exit code and stderr states tests must run first

**Scenario 2 — Stop allowed after edit and test run**
- Given code was edited and a test command was run during the session
- When a Stop event is submitted
- Then this rule does not block the stop

**Scenario 3 — Stop allowed with no edits**
- Given no code was edited during the session
- When a Stop event is submitted
- Then this rule does not block the stop
