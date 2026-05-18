# ADR-012: Adopt Property-Based Testing

## Status

Accepted

## Context and Problem Statement

Ctrl-Loop's precedence resolver (BDR-005) and conflict resolution logic must hold invariants across all possible combinations of rule decisions — not just the cases an engineer thought to write as fixtures. Hand-written unit tests cover the cases the author anticipated; property-based tests generate inputs the author did not. For a security-adjacent policy engine, the difference between "tested for the common cases" and "tested against the space of all inputs" matters.

## Decision Drivers

- The precedence order (`deny > ask > defer > block > …`) must hold for all combinations of conflicting decisions — combinatorial coverage is impractical by hand
- Determinism (BDR-004) means the same input must always produce the same output — a property that is trivially expressible and machine-checkable
- Session state mutations (BDR-007) must be idempotent in specific scenarios — a class of invariant well-suited to property tests
- The TDD cycle (see [ADR-007](007-adopt-tdd-cycle.md)) benefits from having a tool that explores edge cases the developer would not write manually

## Considered Options

- fast-check — mature TypeScript property-based testing library; integrates with `bun test`
- JSVerify — older library; less maintained; weaker TypeScript support
- Hand-written parameterised tests — combinatorial explosion; tests only what the author thought of
- No property-based testing — unit and integration tests only; invariant violations in edge cases go undetected

## Decision Outcome

We will adopt property-based testing constrained by `specs/quality/property-based-testing.md`, using fast-check with `bun test`. Property tests target: the precedence resolver's total ordering invariant, determinism of `engine.process()` for identical inputs, and session state isolation between sessions. Property tests live alongside unit tests in `*.test.ts` files and run as part of the same `bun test` invocation. They complement rather than replace fixture-based integration tests (see [ADR-011](011-adopt-integration-testing-discipline.md)).

## Consequences

- Positive: The precedence resolver and determinism invariants are machine-verified across generated input spaces, not just hand-picked cases
- Positive: fast-check's shrinking produces minimal failing examples, making bug diagnosis straightforward
- Negative: Property tests are slower than unit tests and may require seed-pinning to make CI failures reproducible
- Negative: Writing good generators for complex event types requires more upfront effort than writing a fixture test
