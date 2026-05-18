# BDR-023: Design Mode Allows Contract Documents but Blocks Source Edits

## Status

Proposed

## Behavior

When design mode is active, the agent can write BDRs, ADRs, specs, and README files, but production source edits are blocked.

## Context

Design mode is for establishing behavioral and architectural contracts before implementation. Editing source code in design mode means the agent is skipping the design step. The design artifacts (BDRs, ADRs) must exist before implementation to ensure behavior is intentional.

## Acceptance Criteria

1. Write operations targeting BDR and ADR directories are allowed.
2. Write operations targeting production source directories are denied.
3. README.md edits are allowed.
4. The deny reason for blocked source edits references that source edits require implementation mode.

## Verification

**Scenario 1 — BDR write allowed**
- Given design mode is active
- When a Write event for a file in the BDR directory is submitted
- Then the adapter returns an allow decision

**Scenario 2 — Source edit blocked**
- Given design mode is active
- When an Edit event for a file in a production source directory is submitted
- Then the adapter returns a deny decision with a reason mentioning implementation mode

**Scenario 3 — README edit allowed**
- Given design mode is active
- When a Write event for README.md is submitted
- Then the adapter returns an allow decision
