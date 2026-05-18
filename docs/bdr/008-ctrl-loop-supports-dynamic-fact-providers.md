# BDR-008: Ctrl-Loop Supports Dynamic Fact Providers

## Status

Proposed

## Behavior

Rules can query named fact providers that retrieve dynamic values from the environment at evaluation time.

## Context

Policy decisions often depend on runtime context that cannot be inferred from the event alone: whether the branch is protected, which package manager is in use, the nearest test file for the current edit target, or whether the worktree is dirty. Fact providers give rules a structured, cacheable way to access this context.

## Acceptance Criteria

1. A rule can call a named fact provider with optional input and receive a resolved value.
2. Fact providers are registered at configuration time and resolved lazily during event evaluation.
3. A fact provider that fails does not crash the engine; the engine applies the configured failure policy.
4. Fact results can be cached per event or per session based on the provider's cache policy.

## Verification

**Scenario 1 — Fact resolved in rule**
- Given a fact provider registered as "packageManager" that returns "pnpm"
- When a rule requests the "packageManager" fact during event evaluation
- Then the rule receives the value "pnpm"

**Scenario 2 — Failed fact handled gracefully**
- Given a fact provider that throws an error on every call
- When a rule requests that fact during event evaluation
- Then the engine does not crash and applies the configured failure policy for the event

**Scenario 3 — Cached fact not re-fetched**
- Given a fact provider configured with per-event caching
- When two rules both request the same fact for the same event
- Then the provider is invoked only once
