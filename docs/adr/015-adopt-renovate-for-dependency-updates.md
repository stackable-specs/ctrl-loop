# ADR-015: Adopt Renovate for Dependency Updates

## Status

Accepted

## Context and Problem Statement

Ctrl-Loop rule authors can import any npm package (BDR-039). Ctrl-Loop's own dependencies — the TypeScript compiler, Biome, fast-check, and future additions — age silently without automated updates. Stale dependencies accumulate vulnerabilities and drift from the versions tested in CI. Manual `bun update` cadence is unreliable; a formal policy is needed.

## Decision Drivers

- BDR-039 grants rule authors access to the full npm ecosystem — Ctrl-Loop must model good dependency hygiene
- Vulnerability scanning (see [ADR-016](016-adopt-vulnerability-scanning.md)) identifies problems; Renovate is the mechanism that resolves them
- Security patches should surface as isolated PRs immediately, not batched with routine updates
- Automated PRs must pass the full CI suite (see [ADR-014](014-adopt-github-actions-as-ci.md)) before merge, preserving the test gate

## Considered Options

- Renovate — richer grouping and scheduling configuration; self-hosted or cloud; Conventional Commits-compatible PR titles
- Dependabot — simpler config; less flexible batching; GitHub-native but weaker grouping
- Manual `bun update` on a schedule — unreliable; no isolation between security and routine updates
- No automated updates — dependencies drift indefinitely until a developer notices

## Decision Outcome

We will adopt Renovate constrained by `specs/security/renovate.md`, which enforces: routine dependency updates batched into weekly PRs; security patches routed as standalone PRs that bypass batch scheduling; all Renovate PRs must pass the full CI suite before merge; and Renovate PR titles follow Conventional Commits format (see [ADR-005](005-adopt-conventional-commits.md)) so semantic-release can classify them correctly. Dependabot was considered but rejected in favour of Renovate's grouping flexibility, which keeps PR volume manageable on a high-frequency trunk.

## Consequences

- Positive: Security patches surface as isolated, reviewable PRs within hours of publication, not at the next manual update cycle
- Positive: Batched routine updates reduce PR volume while keeping dependencies current
- Negative: Renovate requires initial configuration (grouping rules, schedule, registry scoping) that takes non-trivial setup time
- Negative: A high volume of Renovate PRs can cause alert fatigue if batching rules are not tuned carefully
