# BDR-004: Ctrl-Loop Evaluates Rules Deterministically

## Status

Proposed

## Behavior

Given the same event, active mode, session state, and rule set, the policy engine always returns the same decision.

## Context

Non-deterministic policy creates unpredictable agent behavior. For audit and fixture-based testing purposes, identical inputs must produce identical outputs. The engine itself must not introduce randomness or time-dependent branching.

## Acceptance Criteria

1. Identical event, mode, state, and fact inputs produce identical decisions across repeated evaluations.
2. Rule evaluation order is stable across calls with the same input.
3. The engine does not use random values or wall-clock time when selecting which decision to return.
4. The final decision for a given input can be independently reproduced by running the same rule set against the same input.

## Verification

**Scenario 1 — Repeated evaluation produces same result**
- Given the same event, mode, and state
- When the engine evaluates the event twice
- Then both evaluations return the same decision kind and reason

**Scenario 2 — Rule order is stable**
- Given a rule set with multiple matching rules
- When the engine evaluates the event twice
- Then the rules are evaluated in the same order both times and the same precedence resolution applies
