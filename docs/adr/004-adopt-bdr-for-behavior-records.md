# ADR-004: Adopt BDR for Behavior Decision Records

## Status

Accepted

## Context and Problem Statement

ADRs (see [ADR-003](003-adopt-madr-for-architectural-decisions.md)) capture structural and technical choices but do not document what Ctrl-Loop must do from the outside. Without a separate behavioral contract, intent is reconstructed by reading rule implementations — conflating policy promise with policy code, and making regressions invisible until a user is affected. Ctrl-Loop already ships 44 BDRs authored before this ADR formalised the practice.

## Decision Drivers

- Behavioral scope must be expressible as a black-box contract a test can verify without reading rule source
- Acceptance criteria must be concrete enough to drive the fixture-based test pattern (BDR-043) directly
- The behavioral record must be distinct from and complementary to the architectural record in ADRs
- Ctrl-Loop's own SDLC modes reference BDRs as the authority for what each mode allows (BDR-022 through BDR-028)

## Considered Options

- BDRs in Markdown — numbered files with Behavior, Acceptance Criteria, and Given/When/Then sections in `docs/bdr/`
- Gherkin feature files — `.feature` files owned by the QA toolchain; couples format to a specific framework
- No formal behavior record — behavior inferred from unit tests and PR descriptions
- Inline test comments — intent expressed as comments inside test files; not independently reviewable

## Decision Outcome

We will adopt BDRs constrained by `specs/practices/bdr.md`, which enforces: each BDR states a single capability in one sentence under `## Behavior` with no implementation references; `## Acceptance Criteria` items pass the black-box test; and `## Verification` contains Given/When/Then scenarios concrete enough to drop into a fixture test. BDRs are the behavioral complement to ADRs (see [ADR-003](003-adopt-madr-for-architectural-decisions.md)) and the authoritative input to the fixture-based policy test suite ([ADR-011](011-adopt-integration-testing-discipline.md)).

## Consequences

- Positive: Behavioral contracts are readable without knowledge of the codebase internals and can be checked by autonomous agents
- Positive: Given/When/Then scenarios provide a direct bridge from specification to fixture test implementation
- Negative: Every new capability requires authoring a BDR before writing implementation, adding overhead
- Negative: Accepted BDR sections are immutable; behavioral changes require superseding BDRs, increasing document count over time
