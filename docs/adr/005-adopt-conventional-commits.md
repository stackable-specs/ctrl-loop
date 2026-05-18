# ADR-005: Adopt Conventional Commits

## Status

Accepted

## Context and Problem Statement

Ctrl-Loop is a library with a public API consumed by rule authors. Without a structured commit format, it is impossible to mechanically derive changelogs, determine the semver bump for a release, or identify breaking changes at a glance in the git log. Free-form commit messages make release automation manual and error-prone.

## Decision Drivers

- Library consumers need a changelog that reliably flags breaking changes before upgrading
- Semver bump decisions (`patch` / `minor` / `major`) should be derivable from commit metadata, not from human judgment at release time
- CI (see [ADR-014](014-adopt-github-actions-as-ci.md)) can enforce the format via commitlint, making the constraint verifiable
- The format must be lightweight enough not to slow down the trunk-based workflow (see [ADR-008](008-adopt-trunk-based-development.md))

## Considered Options

- Conventional Commits — `type(scope): subject` with `BREAKING CHANGE:` footer; tooling ecosystem (commitlint, semantic-release)
- Angular commit format — precursor to Conventional Commits; largely superseded
- Free-form commit messages — human-authored changelogs; manual semver; no machine enforcement
- GitHub squash titles only — PR title as the commit message; enforced at merge time via branch protection

## Decision Outcome

We will adopt Conventional Commits constrained by `specs/practices/conventional-commits.md`, which enforces: every commit subject matches `type(scope): description`; `feat` and `fix` are the only types that advance semver automatically; `BREAKING CHANGE:` in the footer triggers a major bump; and `commitlint` runs as a CI check on every push (see [ADR-014](014-adopt-github-actions-as-ci.md)). Semantic-release consumes the structured log to produce versioned releases and a `CHANGELOG.md` without manual intervention.

## Consequences

- Positive: Changelogs and semver bumps are generated automatically from commit history, eliminating manual release work
- Positive: `BREAKING CHANGE:` footers surface API-incompatible changes in `git log` before a release is cut
- Negative: Commitlint failures block pushes until the commit message is corrected, adding friction for contributors new to the format
- Negative: Squash-merge discipline is required; merge commits with non-conforming subjects silently bypass the check without branch protection
