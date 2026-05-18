# ADR-002: Adopt Bun as the Package Manager and Runtime

## Status

Accepted

## Context and Problem Statement

Ctrl-Loop needs a single committed package manager to guarantee reproducible installs and a single lockfile. As a library whose rules execute user-supplied TypeScript (BDR-003), startup latency and install speed compound across every development cycle. The choice also governs how the test suite (BDR-043) and the Claude Adapter process are launched.

## Decision Drivers

- Reproducible installs via a single committed lockfile (`bun.lockb`) and `bun install --frozen-lockfile` in CI
- Fast cold-start for the Claude Adapter, which is spawned per hook invocation by Claude Code
- Native TypeScript execution without a separate compilation step during development
- Built-in test runner reduces tool sprawl for the fixture-based policy tests (BDR-043)

## Considered Options

- bun — fastest install and test runner; native TS execution; `bun.lockb` lockfile
- pnpm — strict phantom-dependency isolation; `pnpm-lock.yaml`; requires separate installation
- npm — ships with Node.js; `package-lock.json`; slower installs; no native TS execution
- yarn — strong workspaces; requires Corepack or separate installation; extra config burden

## Decision Outcome

We will adopt bun constrained by `specs/platform/bun.md`, which enforces: committing exactly `bun.lockb` and using `bun install --frozen-lockfile` for all CI installs; running the test suite via `bun test`; and using `bun run` for all script execution. pnpm and npm were considered but rejected in favour of bun's lower adapter latency and zero-overhead TypeScript execution, which eliminates a separate `ts-node` or `tsx` dependency.

## Consequences

- Positive: The Claude Adapter process starts faster — relevant because it is invoked synchronously on every Claude Code hook event
- Positive: `bun test` provides a native test runner with no extra dependency for the fixture-based policy tests
- Negative: Bun's ecosystem maturity is lower than npm/pnpm; edge-case compatibility issues may surface with some packages
- Negative: `bun.lockb` is a binary lockfile; diffs in pull requests require `bun install --print-lockfile` to review
