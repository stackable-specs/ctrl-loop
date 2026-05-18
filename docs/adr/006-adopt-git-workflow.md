# ADR-006: Adopt Git for Version Control

## Status

Accepted

## Context and Problem Statement

Ctrl-Loop must be developed collaboratively with a reliable audit trail, branch isolation for in-progress work, and a mechanism for reverting policy changes that cause unintended behavior in production. The version control system is the foundation for the ADR review workflow (see [ADR-003](003-adopt-madr-for-architectural-decisions.md)), the CI pipeline (see [ADR-014](014-adopt-github-actions-as-ci.md)), and the conventional-commit changelog (see [ADR-005](005-adopt-conventional-commits.md)).

## Decision Drivers

- All decisions, behaviors, and code changes must be reviewable and reversible
- The branching model (see [ADR-008](008-adopt-trunk-based-development.md)) and CI platform require standard Git semantics
- GitHub Actions native integration requires a GitHub-hosted Git repository
- Tag-based semver releases (driven by semantic-release) require annotated tags on the default branch

## Considered Options

- Git hosted on GitHub — ubiquitous; native GitHub Actions integration; rich PR review tooling
- Git hosted on GitLab — strong CI/CD, but requires GitLab CI (see [ADR-014](014-adopt-github-actions-as-ci.md) for why GitHub Actions was chosen)
- Mercurial — distributed VCS; negligible ecosystem compared to Git for a public library
- No formal VCS — unacceptable for any production codebase

## Decision Outcome

We will adopt Git constrained by `specs/practices/git.md`, which enforces: a single `main` branch as the default and release target; branch protection rules requiring at least one approval and a passing CI run before merge; force-push to `main` prohibited; and tags signed before pushing. The repository is hosted on GitHub to enable native GitHub Actions integration.

## Consequences

- Positive: Every policy change is auditable, reversible, and tied to a reviewed pull request
- Positive: GitHub's branch protection rules enforce the CI gate without manual process
- Negative: Signed tag enforcement requires contributors to configure GPG or SSH signing locally
- Negative: GitHub hosting creates a dependency on a third-party platform for repository availability
