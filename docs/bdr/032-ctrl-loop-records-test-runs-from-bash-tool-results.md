# BDR-032: Ctrl-Loop Records Test Runs from Bash Tool Results

## Status

Proposed

## Behavior

After a test command completes, the engine records in session state whether tests ran and whether they passed, based on the command output.

## Context

Release mode and Stop enforcement need to know whether tests have passed. Without this state, the engine cannot block "release without passing tests" or enforce "state test outcome in the final answer."

## Acceptance Criteria

1. After a PostToolUse event for a recognized test command, session state marks that tests ran.
2. If the test output indicates passing tests, the passed state is set to true.
3. If the test output indicates failing tests, the passed state is set to false.
4. The test command string and a truncated summary of stdout/stderr are stored in state.

## Verification

**Scenario 1 — Passing test result recorded**
- Given a PostToolUse event for a test command with output indicating all tests passed
- When the engine processes the event
- Then session state records that tests ran and passed

**Scenario 2 — Failing test result recorded**
- Given a PostToolUse event for a test command with output indicating test failures
- When the engine processes the event
- Then session state records that tests ran and did not pass

**Scenario 3 — Non-test Bash command ignored**
- Given a PostToolUse event for a Bash command that is not a test command
- When the engine processes the event
- Then the test-run session state is not modified
