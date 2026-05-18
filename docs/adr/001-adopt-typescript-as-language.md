# ADR-001: Adopt TypeScript as the Implementation Language

## Status

Accepted

## Context and Problem Statement

Ctrl-Loop rules are TypeScript functions evaluated at runtime (BDR-003). The engine itself must be implemented in a language that shares the same type system as those rules — allowing rule authors to import engine types directly, enabling the compiler to catch policy mistakes before deployment, and making the fixture-based test pattern (BDR-043) reliable without runtime casting.

## Decision Drivers

- Rule handlers and engine internals share types (event schemas, decision kinds) — a single language eliminates a translation layer
- Strict TypeScript catches class of defects (missing decision branches, unsafe `any` casts) that matter in a security-adjacent policy engine
- `tsc --noEmit` as a hard CI gate prevents type-broken policies from shipping
- The npm ecosystem that rule authors depend on (BDR-039) requires a Node-compatible runtime

## Considered Options

- TypeScript — typed superset of JavaScript; rules and engine share the same type system
- JavaScript (Node.js) — no compilation step, no type safety; rule authors lose the compiler's help
- Go — excellent performance and single-binary distribution, but incompatible with the npm rule ecosystem
- Python — strong ecosystem but incompatible with the Node.js runtime required by rule authors

## Decision Outcome

We will adopt TypeScript constrained by `specs/language/typescript.md`, which enforces `"strict": true` plus `noUncheckedIndexedAccess`, `noImplicitOverride`, and `noFallthroughCasesInSwitch`; a ban on `any`, non-null assertions, and unsafe type assertions; and `tsc --noEmit` run in CI with any diagnostic treated as a build failure. TypeScript is the only option where rule authors and engine authors share a type-checked contract without an explicit schema bridge.

## Consequences

- Positive: Rule authors get typed event fields without casting (BDR-003); the compiler enforces the contract
- Positive: `tsc --noEmit` in CI (see [ADR-014](014-adopt-github-actions-as-ci.md)) prevents broken rule types from reaching users
- Negative: Strict mode imposes an initial learning curve for contributors unfamiliar with `noUncheckedIndexedAccess` and related flags
- Negative: Compilation adds a build step that pure-JS deployments would not require
