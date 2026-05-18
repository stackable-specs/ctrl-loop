# BDR-025: Testing Mode Protects Tests from Unapproved Edits

## Status

Proposed

## Behavior

When Ctrl-Loop is in testing mode, it allows reading and running tests but requires approval before modifying test files.

## Context

Testing mode is used to validate behavior and diagnose failures. In this mode, tests are treated as the behavioral contract. The agent must not make tests pass by weakening expectations unless the user explicitly approves that change.

## Acceptance Criteria

1. Given testing mode is active, reads of test files are allowed.
2. Given testing mode is active, recognized test commands are allowed.
3. Given testing mode is active, writes to files matching configured test patterns require approval.
4. Given testing mode is active, writes to implementation files are allowed unless another rule blocks them.
5. Given a test edit is intercepted, the user-visible reason states that tests are treated as the behavior contract.

## Verification

**Scenario 1 — Reading a test file**
- Given Ctrl-Loop is in testing mode
- When the agent attempts to read a test file
- Then Ctrl-Loop allows the read

**Scenario 2 — Running tests**
- Given Ctrl-Loop is in testing mode
- When the agent attempts to run a test command
- Then Ctrl-Loop allows the command

**Scenario 3 — Editing a test file**
- Given Ctrl-Loop is in testing mode
- When the agent attempts to edit a test file
- Then Ctrl-Loop returns an approval-required decision with a reason referencing tests as the behavior contract

**Scenario 4 — Editing implementation code**
- Given Ctrl-Loop is in testing mode
- When the agent attempts to edit a source file that is not a test file
- Then Ctrl-Loop allows the edit unless another rule blocks it
