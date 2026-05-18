# ADR-011: Adopt Integration Testing Discipline

## Status

Accepted

## Context and Problem Statement

Unit tests (see [ADR-010](010-adopt-unit-testing-discipline.md)) verify individual components but cannot verify that the Claude Adapter correctly transforms stdin JSON into a Ctrl-Loop decision and back into `hookSpecificOutput` on stdout (BDR-011 through BDR-013). BDR-043 defines a fixture-based policy test pattern specifically designed to exercise the full evaluation path without a live Claude Code session. This pattern is an integration test — it exercises the engine's public `process()` method against real captured event payloads.

## Decision Drivers

- BDR-043 requires the engine to accept a normalized event and return a decision synchronously or as a promise — the fixture test is an integration test by definition
- Async rule timeouts (BDR-006), session state persistence (BDR-007), and fact provider resolution (BDR-008) require more than a unit test to verify end-to-end
- Capturing real event payloads as JSON fixtures provides regression coverage for the adapter's normalization path (BDR-012)
- The integration suite must run in CI (see [ADR-014](014-adopt-github-actions-as-ci.md)) without requiring a live Claude Code process

## Considered Options

- Fixture-based integration tests (BDR-043 pattern) — captured JSON events fed to `engine.process()`; asserts on `decision.kind` and `decision.reason`
- Live Claude Code session tests — requires a running Claude Code instance; non-deterministic; impractical in CI
- Contract tests against the Claude hook JSON schema — validates shape but not policy decisions
- Unit tests only — cannot verify the normalization and output-translation paths end-to-end

## Decision Outcome

We will adopt integration testing constrained by `specs/quality/integration-testing.md`, using the fixture-based pattern from BDR-043: real event payloads captured from live Claude sessions are saved as JSON fixtures under `test/fixtures/`; tests submit them to `engine.process()` and assert on `decision.kind` and `decision.reason`; and the full suite runs via `bun test` in CI. No live Claude Code process is required. Integration tests must not mock the engine internals — they test the engine as a black box, complementing the white-box unit tests (see [ADR-010](010-adopt-unit-testing-discipline.md)).

## Consequences

- Positive: The fixture suite provides regression coverage for the full evaluation path without infrastructure dependencies
- Positive: Fixtures captured from real sessions prove the adapter's normalization is correct in practice, not just in theory
- Negative: Fixture files must be maintained as the event schema evolves; stale fixtures cause false negatives
- Negative: Async rule integration tests require careful fixture design to cover timeout and failure-policy paths without real network calls
