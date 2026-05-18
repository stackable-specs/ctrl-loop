# BDR-001: Ctrl-Loop Processes Normalized Agent Events

## Status

Proposed

## Behavior

The policy engine receives lifecycle events from the agent runtime, evaluates them against defined rules, and returns a semantic decision for each event.

## Context

Agent runtimes fire lifecycle events at specific points — before a tool use, after a tool use, on prompt submission, on session start and stop. Centralizing event processing in one runtime lets users define all policy in one place rather than across per-hook scripts. The supported event surface includes: SessionStart, UserPromptSubmit, PreToolUse, PostToolUse, PostToolUseFailure, Stop, SubagentStart, SubagentStop, TaskCreated, TaskCompleted, PermissionRequest, and PermissionDenied.

## Acceptance Criteria

1. When a valid agent lifecycle event is submitted to the policy engine, it returns one of the defined semantic decisions: allow, deny, ask, defer, block, or noop.
2. Each supported event type produces a valid decision without error.
3. Events of unknown type are handled without throwing; the engine returns a noop or safe fallback.
4. The engine produces a valid decision without requiring Claude Code to be present — any caller that can produce a normalized event can receive a decision.

## Verification

**Scenario 1 — Known event processed**
- Given a valid PreToolUse event is submitted to the policy engine
- When the engine evaluates the event
- Then a decision with a defined kind (allow, deny, ask, defer, block, or noop) is returned

**Scenario 2 — All core event types accepted**
- Given each of the supported event names (SessionStart, UserPromptSubmit, PreToolUse, PostToolUse, Stop, SubagentStart, SubagentStop, TaskCreated, TaskCompleted)
- When each is submitted to the engine in isolation
- Then each produces a decision without error

**Scenario 3 — Unknown event handled safely**
- Given an event with an unrecognized name
- When submitted to the policy engine
- Then the engine returns a noop decision without throwing
