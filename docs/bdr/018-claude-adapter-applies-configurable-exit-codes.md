# BDR-018: Claude Adapter Applies Configurable Exit Codes

## Status

Proposed

## Behavior

The exit codes used for success, policy blocking, and runtime errors are configurable when the adapter is initialized, with well-defined defaults.

## Context

Different operators may have CI environments or monitoring systems that map exit codes to specific behaviors. The defaults (success: 0, policyBlock: 2, runtimeError: 1) must be overridable without code changes.

## Acceptance Criteria

1. The adapter accepts exit code configuration for success, policyBlock, and runtimeError at initialization.
2. When configured with custom exit codes, the adapter uses them in place of the defaults.
3. The default values are used when no exit code configuration is provided: success 0, policyBlock 2, runtimeError 1.
4. Custom exit codes apply consistently to all events and decision types.

## Verification

**Scenario 1 — Custom exit code applied for policy block**
- Given the adapter is configured with policyBlock exit code set to 3
- When a Stop block occurs
- Then the process exits with 3

**Scenario 2 — Defaults used when unconfigured**
- Given the adapter is initialized with no exit code configuration
- When a Stop block occurs
- Then the process exits with 2

**Scenario 3 — Custom runtime error code applied**
- Given the adapter is configured with runtimeError exit code set to 5
- When an uncaught configuration error occurs
- Then the process exits with 5
