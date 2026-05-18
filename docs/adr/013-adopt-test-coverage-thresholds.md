# ADR-013: Adopt Test Coverage Thresholds

## Status

Accepted

## Context and Problem Statement

Ctrl-Loop is a policy engine whose decisions control what an AI agent is allowed to do. A missed code path is a missed policy check. Without enforced coverage thresholds, the TDD cycle (see [ADR-007](007-adopt-tdd-cycle.md)) provides discipline at the individual developer level but no CI-level guarantee that coverage does not regress as the codebase grows. Coverage thresholds provide that regression gate.

## Decision Drivers

- Policy engines have a higher cost-of-miss than typical application code — an uncovered path is a potential policy bypass
- Coverage is already available at zero additional cost via `bun test --coverage` (see [ADR-002](002-adopt-bun-as-package-manager.md))
- CI enforcement (see [ADR-014](014-adopt-github-actions-as-ci.md)) makes thresholds verifiable, not advisory
- Thresholds set a floor, not a target — 100% is not required; uncovered dead-end paths (known safe) can be excluded

## Considered Options

- `bun test --coverage` with enforced thresholds — native; zero additional dependency
- Istanbul/nyc — separate coverage tool; redundant with bun's built-in coverage
- No coverage enforcement — thresholds tracked manually; silently degresses over time
- 100% line coverage required — achievable but creates incentive to write coverage-maximising tests rather than meaningful ones

## Decision Outcome

We will adopt test coverage thresholds constrained by `specs/quality/test-coverage.md`, configured via `bunfig.toml` with per-file and aggregate thresholds enforced in CI (see [ADR-014](014-adopt-github-actions-as-ci.md)). Coverage is collected across unit tests (see [ADR-010](010-adopt-unit-testing-discipline.md)) and integration tests (see [ADR-011](011-adopt-integration-testing-discipline.md)) combined. Thresholds are set to fail the build on regression, not to require 100%. The precedence resolver and event normalizer are held to higher per-file thresholds given their security relevance.

## Consequences

- Positive: Coverage regressions in policy-critical paths are caught in CI before they reach main
- Positive: No additional dependency — `bun test --coverage` provides the data
- Negative: Coverage thresholds create pressure to write coverage-maximising tests that do not add meaningful assertions
- Negative: Per-file thresholds require maintenance as new files are added — new files start at 0% and temporarily suppress the global threshold
