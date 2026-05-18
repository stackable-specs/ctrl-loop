# ADR-003: Adopt MADR for Architectural Decision Records

## Status

Accepted

## Context and Problem Statement

Ctrl-Loop is a policy engine whose design involves non-obvious choices: why precedence over first-match, why bun over npm, why fixture-based testing over live-session testing. These decisions made in conversation evaporate. Without a versioned record stored next to the code, future contributors re-debate resolved questions or silently drift from the original intent.

## Decision Drivers

- Decisions must be co-located with the code they govern and reviewed through the same PR workflow
- The format must be scannable in seconds so contributors get the "why" without reading prose
- `ADR-NNN` references used throughout specs must resolve to documents with a guaranteed structure
- The supersession workflow must be explicit so the log remains authoritative as the engine evolves

## Considered Options

- MADR in Markdown — numbered files with fixed section layout in `docs/adr/`
- Confluence/wiki pages — editable by anyone, not co-located with code, no review gate
- RFC documents in a shared drive — long-form, not co-located, no monotonic numbering
- No formal ADR process — decisions recorded only in PR descriptions or commit messages

## Decision Outcome

We will adopt MADR constrained by `specs/practices/adr.md`, which enforces: files named `NNN-short-title.md` with three-digit zero-padded monotonic sequence numbers; every ADR contains `Status`, `Context and Problem Statement`, `Considered Options`, `Decision Outcome`, and `Consequences` sections; decisions phrased as "We will …" once Accepted; and supersession recorded in the earlier ADR's `Status` line. ADRs are proposed via PR and reviewed alongside the code they motivate.

## Consequences

- Positive: Any contributor can scan `docs/adr/` to understand why the engine is shaped the way it is, without reading source
- Positive: `ADR-NNN` references in specs and BDRs resolve to real, conforming documents
- Negative: Every architectural decision requires a PR, adding lightweight overhead to the decision workflow
- Negative: Accepted ADRs are immutable; changing a decision requires authoring a new ADR rather than editing in place
