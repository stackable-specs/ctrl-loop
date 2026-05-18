# ADR-014: Adopt GitHub Actions as the CI Platform

## Status

Accepted

## Context and Problem Statement

Every push to main and every pull request must run type-check, lint, unit tests, integration tests, coverage enforcement, and commitlint before merge. Without a defined CI platform with hardened workflow structure, these gates are voluntary, secrets leak through poorly scoped tokens, and supply-chain attacks enter via unpinned third-party actions.

## Decision Drivers

- Native integration with the GitHub repository hosting Ctrl-Loop (see [ADR-006](006-adopt-git-workflow.md))
- OIDC federation replaces long-lived publish secrets for npm releases
- Hosted runners require no infrastructure to operate
- Supply-chain hygiene: action pinning to 40-character SHAs and minimal permission scoping

## Considered Options

- GitHub Actions — hosted runners; native OIDC; marketplace ecosystem; native GitHub integration
- GitLab CI — requires repository migration or mirroring; incompatible with GitHub-native workflows
- CircleCI — third-party SaaS; separate auth surface; extra cost
- Jenkins — self-hosted; operational overhead; no native OIDC to GitHub

## Decision Outcome

We will adopt GitHub Actions constrained by `specs/delivery/github-actions.md`, which enforces: all workflows live under `.github/workflows/` with a top-level `name:`; every third-party action is pinned to a full 40-character commit SHA; `permissions:` are declared explicitly at workflow or job level starting from `contents: read`; jobs declare `timeout-minutes:`; and secrets are never interpolated directly into `run:` scripts. The CI workflow runs `bun install --frozen-lockfile`, `biome ci`, `tsc --noEmit`, `bun test --coverage`, and `commitlint` in that order.

## Consequences

- Positive: CI runs in the same platform as code review — no cross-service auth to manage
- Positive: OIDC federation replaces long-lived npm publish tokens in the release workflow
- Negative: Workflow YAML verbosity increases due to mandatory SHA pinning and explicit permission blocks
- Negative: Marketplace action availability creates temptation to pull in unpinned dependencies that the spec prohibits
