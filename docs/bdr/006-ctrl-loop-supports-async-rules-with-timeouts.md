# BDR-006: Ctrl-Loop Supports Async Rules with Timeouts

## Status

Proposed

## Behavior

Rules may perform asynchronous operations and are bounded by a configurable per-rule timeout that prevents indefinite hangs.

## Context

Useful policy decisions often require external context: nearest test file, git state, package manager, or a third-party LLM assessment. These operations are inherently asynchronous. Without timeouts, a hung rule would stall the hook and block the agent indefinitely.

## Acceptance Criteria

1. A rule that performs an async operation and returns within the configured timeout produces a valid decision.
2. A rule that exceeds its timeout does not block event processing indefinitely; the engine applies its configured failure policy for the event.
3. The per-rule timeout is configurable in milliseconds.
4. A timed-out rule does not cause unhandled promise rejections visible to the caller.

## Verification

**Scenario 1 — Async rule completes within timeout**
- Given a rule that resolves after 100ms and a timeout configured at 5000ms
- When the event is submitted
- Then the engine returns the rule's decision

**Scenario 2 — Async rule exceeds timeout**
- Given a rule configured with a 200ms timeout that never resolves
- When the event is submitted
- Then the engine applies the failure policy within approximately 300ms without hanging indefinitely

**Scenario 3 — Timeout does not produce unhandled rejection**
- Given a timed-out async rule
- When the engine proceeds past the timeout
- Then no unhandled promise rejection is observable
