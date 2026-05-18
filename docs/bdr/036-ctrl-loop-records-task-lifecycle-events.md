# BDR-036: Ctrl-Loop Records Task Lifecycle Events

## Status

Proposed

## Behavior

When a task is created or completed, the engine records the event in session state with the task ID, subject, and timestamp.

## Context

Agents use tasks to track work items. Recording task lifecycle enables rules to condition behavior on task state — for example, requiring all created tasks to be completed before allowing a stop. Real captured event logs confirm TaskCreated and TaskCompleted events carry task ID and subject fields.

## Acceptance Criteria

1. A TaskCreated event adds an entry to the tasks state list with the event name, task ID, subject, and timestamp.
2. A TaskCompleted event adds a corresponding entry.
3. The task event history is accessible to rules during subsequent event processing.
4. Missing task fields are handled without error.

## Verification

**Scenario 1 — TaskCreated recorded**
- Given a TaskCreated event with a task ID and subject
- When the engine processes the event
- Then the tasks state list contains the task entry with the event name and task details

**Scenario 2 — TaskCompleted recorded**
- Given a TaskCompleted event for a previously created task
- When the engine processes the event
- Then the tasks state list contains a completion entry

**Scenario 3 — Missing task fields handled**
- Given a TaskCreated event without a subject field
- When the engine processes the event
- Then no error is thrown and the entry is added with the available fields
