# BDR-024: Implementation Mode Injects TDD Guidance

## Status

Proposed

## Behavior

When implementation mode is active and the agent edits a source file, the engine injects context identifying the nearest test file and suggesting the test-first workflow.

## Context

Implementation mode enforces engineering discipline. Identifying the nearest test file and prompting for a failing test before editing source reduces regressions and encourages test-first behavior. The guidance is injected as additionalContext so it informs the agent's reasoning without blocking the edit.

## Acceptance Criteria

1. A source file edit in implementation mode receives an allow decision with context naming the nearest test file.
2. When no test file is found, the context still suggests creating a failing test before implementing.
3. The guidance includes a suggested test command using the project's detected package manager.
4. The guidance does not block the edit; it is informational context only.

## Verification

**Scenario 1 — TDD ctrl-loop with nearest test file**
- Given implementation mode is active and a nearest test file exists for the edit target
- When an Edit event for a source file is submitted
- Then the allow response includes context naming the test file and a suggested test command

**Scenario 2 — TDD ctrl-loop without test file**
- Given implementation mode is active and no test file is found for the edit target
- When an Edit event for a source file is submitted
- Then the allow response includes context suggesting test creation

**Scenario 3 — Edit is not blocked**
- Given implementation mode is active
- When a source file Edit event is submitted
- Then the decision kind is allow, not ask or deny
