# BDR-044: Ctrl-Loop Supports Debug Verbosity Logging

## Status

Proposed

## Behavior

An operator can configure a debug verbosity level so that the ctrl-loop system writes diagnostic log files to a `.ctrl-loop/` directory, enabling inspection of evaluation activity without modifying a live session.

## Context

Rule authors and operators need to understand why the ctrl-loop engine reached a particular decision — which facts were evaluated, which conditions matched, and what policy was applied. Without structured debug output, diagnosing incorrect or unexpected behavior requires either adding temporary rule changes or reading opaque hook output. A configurable verbosity level written to a stable directory lets operators dial in the signal they need and review it after the fact.

## Acceptance Criteria

1. When debug logging is enabled at any verbosity level above off, at least one log file appears under `.ctrl-loop/` after a hook event is processed.
2. The system supports at least three distinct verbosity levels (for example: off, info, debug); each higher level includes all output from the level below it plus additional detail.
3. When verbosity is set to off, no log files are written and the `.ctrl-loop/` directory is not created.
4. At the highest verbosity level, the log records the event type, each fact evaluated, each condition result, and the final policy decision for the processed event.
5. If the `.ctrl-loop/` directory does not exist when logging is first triggered, the system creates it automatically without requiring manual setup.

## Verification

**Scenario 1 — Logging disabled produces no output**
- Given the ctrl-loop system is configured with verbosity set to off
- When a hook event is processed
- Then no files are written to `.ctrl-loop/` and the directory is not created

**Scenario 2 — Info level produces summary log**
- Given the ctrl-loop system is configured with verbosity set to info
- When a hook event is processed
- Then a log file appears in `.ctrl-loop/` containing at minimum the event type and the final policy decision

**Scenario 3 — Debug level produces full trace**
- Given the ctrl-loop system is configured with verbosity set to debug
- When a hook event is processed
- Then a log file appears in `.ctrl-loop/` containing the event type, all facts evaluated, each condition result, and the final policy decision

**Scenario 4 — Directory auto-creation**
- Given the `.ctrl-loop/` directory does not exist and verbosity is set above off
- When the first hook event is processed
- Then the `.ctrl-loop/` directory is created and the log file is written into it without error

**Scenario 5 — Higher level is a superset of lower level**
- Given the system is run twice with the same event, once at info and once at debug
- When the log files from both runs are compared
- Then every field present in the info log is also present in the debug log, and the debug log contains additional fields
