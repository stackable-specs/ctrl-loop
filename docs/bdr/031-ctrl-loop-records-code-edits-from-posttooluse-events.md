# BDR-031: Ctrl-Loop Records Code Edits from PostToolUse Events

## Status

Proposed

## Behavior

After a successful file edit on a source file, the engine records in session state that code was edited, including the file path and timestamp.

## Context

Downstream rules — particularly Stop enforcement — need to know whether code was modified during the session. Without this state, the Stop rule cannot require tests before the session ends. Documentation edits are excluded because they do not require test validation.

## Acceptance Criteria

1. After a successful Edit, Write, or MultiEdit PostToolUse event on a source file, session state marks that code was edited.
2. The edited file path is appended to the session state's list of edited files.
3. The timestamp of the last edit is recorded.
4. Edits to documentation files (BDRs, ADRs, READMEs) do not trigger code-edit state tracking.

## Verification

**Scenario 1 — Source edit recorded**
- Given a PostToolUse event for an Edit on a source file
- When the engine processes the event
- Then session state indicates code was edited and the file path appears in the edited files list

**Scenario 2 — Documentation edit not recorded as code edit**
- Given a PostToolUse event for a Write on a documentation file
- When the engine processes the event
- Then the code-edited session state remains unchanged

**Scenario 3 — Timestamp updated**
- Given two successive PostToolUse edit events
- When both are processed
- Then the last-edited timestamp reflects the more recent event
