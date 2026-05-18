# ADR-008: Adopt Trunk-Based Development

## Status

Accepted

## Context and Problem Statement

Ctrl-Loop is a library with a single released artifact per semver version. Long-lived feature branches cause merge conflicts in rule schema types, delay integration feedback, and create divergence between what is tested in CI and what is actually shipped. A branching model must be chosen that keeps the main branch releasable at all times and keeps integration feedback loops short.

## Decision Drivers

- The main branch must be releasable at any commit — required by the semantic-release workflow (see [ADR-005](005-adopt-conventional-commits.md))
- Short integration cycles catch type-contract breaks (ADR-001) before they accumulate
- A small team does not benefit from the overhead of gitflow release branches and hotfix tracks
- CI (see [ADR-014](014-adopt-github-actions-as-ci.md)) runs on every push to main and every PR, making frequent integration safe

## Considered Options

- Trunk-based development — short-lived branches (≤2 days), merge to main frequently, main is always releasable
- Gitflow — long-lived `feature/`, `release/`, and `hotfix/` branches; overhead unsuited to a small team with one active release line
- GitHub Flow — PR-based, similar to trunk-based; less explicit about branch lifetime and feature flag usage
- No branching model — each contributor decides; unverifiable, leads to inconsistent merge hygiene

## Decision Outcome

We will adopt trunk-based development constrained by `specs/practices/trunk-based-development.md`, which enforces: feature branches live for at most two days before merging; direct commits to `main` are prohibited (all changes via PR); every PR must pass the full CI suite (see [ADR-014](014-adopt-github-actions-as-ci.md)) before merge; and incomplete work is hidden behind feature flags rather than long-lived branches. gitflow was considered and rejected because Ctrl-Loop has a single release track and a small team — the additional branch management overhead produces no benefit.

## Consequences

- Positive: `main` is always in a releasable state; semantic-release can cut a version from any passing commit
- Positive: Short branch lifetimes mean type-contract breaks are caught within a day rather than accumulating across a long-lived branch
- Negative: Incomplete features require feature flags rather than branch isolation, adding conditional code paths during development
- Negative: High PR frequency increases reviewer load unless PR scope is kept small and commits are self-contained
