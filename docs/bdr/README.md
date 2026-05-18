# Behavior Decision Records

BDRs describe the externally observable behavior of the ctrl-loop policy engine. Each BDR captures one capability the system promises to uphold, expressed as black-box acceptance criteria and Given/When/Then verification scenarios.

## Core Runtime

| # | Title | Status |
|---|-------|--------|
| [BDR-001](001-ctrl-loop-processes-normalized-agent-events.md) | Ctrl-Loop Processes Normalized Agent Events | Proposed |
| [BDR-002](002-ctrl-loop-preserves-raw-runtime-payloads.md) | Ctrl-Loop Preserves Raw Runtime Payloads | Proposed |
| [BDR-003](003-ctrl-loop-supports-typescript-rules.md) | Ctrl-Loop Supports TypeScript Rules | Proposed |
| [BDR-004](004-ctrl-loop-evaluates-rules-deterministically.md) | Ctrl-Loop Evaluates Rules Deterministically | Proposed |
| [BDR-005](005-ctrl-loop-resolves-conflicting-decisions-by-precedence.md) | Ctrl-Loop Resolves Conflicting Decisions by Precedence | Proposed |
| [BDR-006](006-ctrl-loop-supports-async-rules-with-timeouts.md) | Ctrl-Loop Supports Async Rules with Timeouts | Proposed |
| [BDR-007](007-ctrl-loop-supports-session-state-across-events.md) | Ctrl-Loop Supports Session State Across Events | Proposed |
| [BDR-008](008-ctrl-loop-supports-dynamic-fact-providers.md) | Ctrl-Loop Supports Dynamic Fact Providers | Proposed |
| [BDR-009](009-ctrl-loop-explains-policy-evaluation.md) | Ctrl-Loop Explains Policy Evaluation | Proposed |
| [BDR-010](010-ctrl-loop-redacts-sensitive-data.md) | Ctrl-Loop Redacts Sensitive Data | Proposed |

## Claude Adapter

| # | Title | Status |
|---|-------|--------|
| [BDR-011](011-claude-adapter-reads-hook-json-from-stdin.md) | Claude Adapter Reads Hook JSON from stdin | Proposed |
| [BDR-012](012-claude-adapter-normalizes-claude-hook-events.md) | Claude Adapter Normalizes Claude Hook Events | Proposed |
| [BDR-013](013-claude-adapter-emits-hook-specific-output.md) | Claude Adapter Emits hookSpecificOutput | Proposed |
| [BDR-014](014-claude-adapter-supports-structured-deny-ask-defer-allow.md) | Claude Adapter Supports Structured Deny, Ask, Defer, Allow | Proposed |
| [BDR-015](015-claude-adapter-supports-updated-input.md) | Claude Adapter Supports updatedInput | Proposed |
| [BDR-016](016-claude-adapter-supports-additional-context.md) | Claude Adapter Supports additionalContext | Proposed |
| [BDR-017](017-claude-adapter-separates-policy-blocks-from-runtime-errors.md) | Claude Adapter Separates Policy Blocks from Runtime Errors | Proposed |
| [BDR-018](018-claude-adapter-applies-configurable-exit-codes.md) | Claude Adapter Applies Configurable Exit Codes | Proposed |
| [BDR-019](019-claude-adapter-handles-unknown-claude-events-safely.md) | Claude Adapter Handles Unknown Claude Events Safely | Proposed |
| [BDR-020](020-claude-adapter-preserves-agent-and-subagent-context.md) | Claude Adapter Preserves Agent and Subagent Context | Proposed |

## SDLC Modes

| # | Title | Status |
|---|-------|--------|
| [BDR-021](021-ctrl-loop-supports-active-sdlc-modes.md) | Ctrl-Loop Supports Active SDLC Modes | Proposed |
| [BDR-022](022-planning-mode-blocks-implementation.md) | Planning Mode Blocks Implementation | Proposed |
| [BDR-023](023-design-mode-allows-contract-documents-but-blocks-source-edits.md) | Design Mode Allows Contract Documents but Blocks Source Edits | Proposed |
| [BDR-024](024-implementation-mode-injects-tdd-guidance.md) | Implementation Mode Injects TDD Guidance | Proposed |
| [BDR-025](025-testing-mode-protects-tests-from-unapproved-edits.md) | Testing Mode Protects Tests from Unapproved Edits | Proposed |
| [BDR-026](026-verification-mode-prevents-continued-implementation.md) | Verification Mode Prevents Continued Implementation | Proposed |
| [BDR-027](027-review-mode-allows-inspection-but-blocks-mutation.md) | Review Mode Allows Inspection but Blocks Mutation | Proposed |
| [BDR-028](028-release-mode-gates-publication-actions.md) | Release Mode Gates Publication Actions | Proposed |
| [BDR-029](029-ctrl-loop-supports-explicit-mode-switching.md) | Ctrl-Loop Supports Explicit Mode Switching | Proposed |
| [BDR-030](030-ctrl-loop-supports-mode-locking.md) | Ctrl-Loop Supports Mode Locking | Proposed |

## Lifecycle and State

| # | Title | Status |
|---|-------|--------|
| [BDR-031](031-ctrl-loop-records-code-edits-from-posttooluse-events.md) | Ctrl-Loop Records Code Edits from PostToolUse Events | Proposed |
| [BDR-032](032-ctrl-loop-records-test-runs-from-bash-tool-results.md) | Ctrl-Loop Records Test Runs from Bash Tool Results | Proposed |
| [BDR-033](033-ctrl-loop-enforces-stop-completion-criteria.md) | Ctrl-Loop Enforces Stop Completion Criteria | Proposed |
| [BDR-034](034-ctrl-loop-evaluates-final-assistant-message-on-stop.md) | Ctrl-Loop Evaluates Final Assistant Message on Stop | Proposed |
| [BDR-035](035-ctrl-loop-records-subagent-lifecycle-events.md) | Ctrl-Loop Records Subagent Lifecycle Events | Proposed |
| [BDR-036](036-ctrl-loop-records-task-lifecycle-events.md) | Ctrl-Loop Records Task Lifecycle Events | Proposed |
| [BDR-037](037-ctrl-loop-applies-policy-under-bypass-permissions.md) | Ctrl-Loop Applies Policy Under bypassPermissions | Proposed |
| [BDR-038](038-ctrl-loop-handles-large-tool-responses-safely.md) | Ctrl-Loop Handles Large Tool Responses Safely | Proposed |

## Integration

| # | Title | Status |
|---|-------|--------|
| [BDR-039](039-ctrl-loop-allows-third-party-typescript-libraries-in-rules.md) | Ctrl-Loop Allows Third-Party TypeScript Libraries in Rules | Proposed |
| [BDR-040](040-ctrl-loop-validates-third-party-model-outputs-before-decisions.md) | Ctrl-Loop Validates Third-Party Model Outputs Before Decisions | Proposed |
| [BDR-041](041-ctrl-loop-supports-preset-rules.md) | Ctrl-Loop Supports Preset Rules | Proposed |
| [BDR-042](042-ctrl-loop-supports-project-specific-overrides.md) | Ctrl-Loop Supports Project-Specific Overrides | Proposed |
| [BDR-043](043-ctrl-loop-supports-fixture-based-policy-tests.md) | Ctrl-Loop Supports Fixture-Based Policy Tests | Proposed |
| [BDR-044](044-ctrl-loop-supports-debug-verbosity-logging.md) | Ctrl-Loop Supports Debug Verbosity Logging | Proposed |
| [BDR-045](045-ctrl-loop-supports-fluent-rule-builder.md) | Ctrl-Loop Supports Fluent Rule Builder | Proposed |
| [BDR-046](046-ctrl-loop-matches-rule-paths-with-glob-patterns.md) | Ctrl-Loop Matches Rule Paths with Glob Patterns | Proposed |
