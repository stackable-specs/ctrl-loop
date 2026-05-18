# ADR-007: Adopt the Red-Green-Refactor TDD Cycle

## Status

Accepted

## Context and Problem Statement

Ctrl-Loop enforces TDD discipline on the AI agents it governs (BDR-024: Implementation Mode injects test-first guidance on every source edit). Adopting the same discipline for Ctrl-Loop's own development is not optional — it would be inconsistent to enforce a practice on users that the project does not follow itself. Additionally, the fixture-based policy test pattern (BDR-043) depends on tests being written before rule implementations to validate that fixtures produce expected decisions before code is written to pass them.

## Decision Drivers

- Consistency: Ctrl-Loop's own SDLC mode enforcement makes TDD the stated norm; the engine must model it
- The fixture test pattern (BDR-043) requires tests to fail before implementation to prove the fixture is correct
- Determinism (BDR-004) is only verifiable if every decision path has a corresponding failing test written before the implementation
- Commits only at green states keeps the git log a reliable regression baseline (see [ADR-005](005-adopt-conventional-commits.md))

## Considered Options

- TDD (test-first) — failing test written before production code; minimum implementation to pass; refactor only when green
- Test-after — implementation first, tests added for coverage; loses design pressure and fixture validity proof
- BDD with Cucumber — Gherkin scenarios drive acceptance tests but do not govern the inner development loop
- No prescribed testing order — each contributor chooses per feature; unverifiable in code review

## Decision Outcome

We will adopt the Red-Green-Refactor cycle constrained by `specs/practices/tdd.md`, which enforces: a failing test must be written and observed to fail before any production code; the minimum production code needed to pass the current test is written (no speculative implementation); and refactoring is permitted only while the full suite is green. Commits are allowed only at green states. The unit and integration testing disciplines that the cycle operates within are defined in [ADR-010](010-adopt-unit-testing-discipline.md) and [ADR-011](011-adopt-integration-testing-discipline.md).

## Consequences

- Positive: Every production rule and engine path is covered by a test that was proven to fail before the implementation existed
- Positive: The fixture-based regression tests (BDR-043) are trustworthy because failing fixtures were observed before the rule was written
- Negative: Short, disciplined cycles require reverting and splitting work when a cycle grows too large, which can feel disruptive
- Negative: Contributors unfamiliar with TDD require coaching to internalize the "one failing test at a time" constraint
