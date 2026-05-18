# ADR-009: Adopt Biome for Linting and Formatting

## Status

Accepted

## Context and Problem Statement

Ctrl-Loop's TypeScript codebase (see [ADR-001](001-adopt-typescript-as-language.md)) requires consistent formatting and lint enforcement to prevent style debates in PR reviews and to catch common error patterns. Two separate tools (ESLint + Prettier) are the conventional choice but add configuration surface, plugin version conflicts, and slower CI runs — a compounding cost given the frequent merges of trunk-based development (see [ADR-008](008-adopt-trunk-based-development.md)).

## Decision Drivers

- A single tool replacing ESLint + Prettier reduces configuration surface and eliminates plugin version conflicts
- Biome runs significantly faster than ESLint + Prettier, keeping CI (see [ADR-014](014-adopt-github-actions-as-ci.md)) fast under frequent merges
- Biome's formatter is opinionated and config-minimal, eliminating formatting debates
- Native bun compatibility (see [ADR-002](002-adopt-bun-as-package-manager.md)) — `bun run biome` with no extra wrapper

## Considered Options

- Biome — single binary; linter + formatter; replaces ESLint + Prettier; fast
- ESLint + Prettier — industry standard; rich plugin ecosystem; two separate tools with frequent version conflicts
- oxc (linter only) — faster than ESLint, but no formatter; still requires Prettier as a companion
- No linter — formatting disputes handled in PR reviews; error-prone patterns caught only at runtime

## Decision Outcome

We will adopt Biome constrained by `specs/quality/biome.md`, which enforces: `biome check --write` for format and lint in one pass; `biome ci` as a hard CI gate with no auto-fix (see [ADR-014](014-adopt-github-actions-as-ci.md)); a `biome.json` committed at the repo root; and no ESLint or Prettier configuration files in the repository. ESLint + Prettier were considered but rejected in favour of Biome's single-binary simplicity and speed advantage, which matters under the high merge frequency of trunk-based development.

## Consequences

- Positive: One tool, one config file, one CI command — no plugin version matrix to maintain
- Positive: `biome check` runs faster than ESLint + Prettier combined, keeping CI feedback loops short
- Negative: Biome's rule coverage is smaller than ESLint's full plugin ecosystem; some niche lint rules are unavailable
- Negative: Migrating to Biome requires removing existing ESLint and Prettier configs and resolving any formatting differences in one pass
