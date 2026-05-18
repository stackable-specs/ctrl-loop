# BDR-009: Ctrl-Loop Explains Policy Evaluation

## Status

Proposed

## Behavior

When explain mode is enabled, the engine returns a structured explanation of which mode was active, which rules matched or were skipped, which facts were accessed, and what the final decision was.

## Context

Policy debugging requires visibility into why a decision was made. Without explain output, users cannot diagnose surprising allow or deny decisions, and cannot verify that rules are being applied as intended.

## Acceptance Criteria

1. When explain mode is enabled, the response includes the active mode at evaluation time.
2. The explanation lists each rule that matched the event and the decision it produced.
3. The explanation includes each fact that was accessed during evaluation.
4. The explanation includes the final resolved decision and identifies which rule produced it.

## Verification

**Scenario 1 — Explain output for deny decision**
- Given explain mode is enabled and a deny rule matches an event
- When the event is submitted
- Then the response includes the matched rule ID, the deny reason, and the active mode name

**Scenario 2 — Explain output for allow with context**
- Given explain mode is enabled and a rule returns allow with additionalContext
- When the event is submitted
- Then the response includes the rule ID and the context string that was injected

**Scenario 3 — Facts appear in explain output**
- Given explain mode is enabled and a rule accesses a "packageManager" fact
- When the event is submitted
- Then the explanation lists "packageManager" as an accessed fact
