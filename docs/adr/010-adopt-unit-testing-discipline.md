# ADR-010: Adopt Unit Testing Discipline

## Status

Accepted

## Context and Problem Statement

Ctrl-Loop's engine evaluates rules deterministically given identical inputs (BDR-004). This property makes unit testing the primary reliability mechanism — individual rule handlers, the precedence resolver, the session state manager, and the event normalizer can all be verified in isolation without spawning a Claude Code process. Without a defined unit testing discipline, coverage is ad-hoc and the determinism guarantee is not systematically verified.

## Decision Drivers

- BDR-004 guarantees deterministic output for a given input — unit tests directly verify this invariant
- Rule handlers are pure (or async-isolated) functions; they can be tested without infrastructure
- The TDD cycle (see [ADR-007](007-adopt-tdd-cycle.md)) requires a fast inner loop; unit tests must run in milliseconds
- bun's native test runner (see [ADR-002](002-adopt-bun-as-package-manager.md)) provides `bun test` with no additional dependency

## Considered Options

- `bun test` — native test runner; Jest-compatible API; no extra dependency; fast
- Vitest — fast, Jest-compatible; requires an extra dependency with bun
- Jest — widely used; slower; requires extra setup for TypeScript and bun
- No unit test framework — ad-hoc scripts; no coverage reporting; no assertion library

## Decision Outcome

We will adopt unit testing constrained by `specs/quality/unit-testing.md`, which enforces: tests colocated with source files or in a `__tests__` directory; `bun test` as the sole test runner; test files named `*.test.ts`; and coverage collected via `bun test --coverage`. Tests must not depend on the file system, network, or external processes — those scenarios belong in integration tests (see [ADR-011](011-adopt-integration-testing-discipline.md)). The TDD cycle (see [ADR-007](007-adopt-tdd-cycle.md)) governs the order in which tests are written.

## Consequences

- Positive: Pure-function rule handlers and the precedence resolver are fully testable without any infrastructure setup
- Positive: `bun test` runs the full unit suite in milliseconds, keeping the TDD inner loop fast
- Negative: Unit tests alone cannot verify end-to-end adapter behavior (stdin → stdout) — that requires the integration suite
- Negative: Async rule timeouts (BDR-006) require careful fake-timer setup to test without real wait time
