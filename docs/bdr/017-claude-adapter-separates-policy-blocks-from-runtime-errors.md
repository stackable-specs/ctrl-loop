# BDR-017: Claude Adapter Separates Policy Blocks from Runtime Errors

## Status

Proposed

## Behavior

The Claude adapter uses distinct exit codes to distinguish intentional policy blocking from hook runtime errors from successful execution.

## Context

Claude Code and operators monitoring hooks need to distinguish "policy said no" from "the hook script crashed." Conflating the two makes debugging impossible and can cause operators to treat every policy denial as a hook failure requiring investigation.

## Acceptance Criteria

1. A successful decision (any semantic decision converted to structured output) exits with code 0.
2. A block decision targeting the Stop event exits with the configured policy-block exit code (default 2).
3. A hook runtime error — uncaught exception, configuration failure, invalid event payload — exits with the runtime-error exit code (default 1).
4. A policy deny decision on PreToolUse exits with code 0 via structured output, not the policy-block code.

## Verification

**Scenario 1 — Policy deny exits 0**
- Given a rule that denies a PreToolUse event
- When the adapter processes the event
- Then stdout contains structured deny output and the process exits with 0

**Scenario 2 — Stop block exits 2**
- Given a rule that blocks a Stop event
- When the adapter processes the Stop event
- Then stderr contains the block reason and the process exits with 2

**Scenario 3 — Runtime error exits 1**
- Given the hook configuration cannot be loaded due to an error
- When the adapter is invoked
- Then the process exits with 1 and the error is reported to stderr
