# Ctrl-Loop Policy Engine — Specification

> Compiled from BDR-001 through BDR-046. All behaviors listed here are **Proposed**.

---

## Overview

**Ctrl-Loop** is a programmable policy engine for AI agent runtimes. It intercepts lifecycle events fired by an agent (Claude Code or compatible), evaluates them against user-defined TypeScript rules, and returns a semantic decision that controls what the agent is allowed to do.

The primary integration point is the **Claude Adapter**, a thin process that reads Claude Code hook events from stdin, runs them through the Ctrl-Loop engine, and writes structured `hookSpecificOutput` JSON to stdout. Claude Code uses that output to allow, deny, ask the user, or defer to external approval for any given action.

Ctrl-Loop is not a static configuration file. Rules are TypeScript functions with access to typed event fields, async operations, session state, fact providers, and the full npm ecosystem.

---

## Architecture at a Glance

```
Claude Code runtime
    │
    │  hook event JSON (stdin)
    ▼
Claude Adapter
    │  normalizes event
    ▼
ctrl-loop Policy Engine
    │  evaluates rules → semantic decision
    ▼
Claude Adapter
    │  translates to hookSpecificOutput JSON (stdout) + exit code
    ▼
Claude Code runtime
```

---

## 1. Core Runtime

### 1.1 Event Processing (BDR-001)

The engine processes lifecycle events fired by the agent runtime and returns a **semantic decision** for each one.

**Supported event types:**

| Event | When it fires |
|---|---|
| `SessionStart` | A new agent session begins |
| `UserPromptSubmit` | The user submits a prompt |
| `PreToolUse` | Before a tool call executes |
| `PostToolUse` | After a tool call succeeds |
| `PostToolUseFailure` | After a tool call fails |
| `Stop` | The agent signals completion |
| `SubagentStart` | A subagent is spawned |
| `SubagentStop` | A subagent finishes |
| `TaskCreated` | A task is created |
| `TaskCompleted` | A task is completed |
| `PermissionRequest` | A permission check is requested |
| `PermissionDenied` | A permission is denied |

**Guarantee:** Unknown event types never cause a crash. The engine returns `noop` for unrecognized events.

### 1.2 Decision Types

Every evaluation returns one of the following decisions:

| Decision | Meaning |
|---|---|
| `allow` | The action proceeds |
| `deny` | The action is blocked outright |
| `ask` | Pause and ask the user to approve |
| `defer` | Defer to an external approval system |
| `block` | Halt the agent (used on Stop events) |
| `noop` | No opinion; engine passes through |

### 1.3 Raw Payload Preservation (BDR-002)

Every event accessible inside a rule carries a `raw` field containing the original unmodified payload. Normalization never removes or alters this. Rules can read `raw` to access fields not yet covered by the typed schema.

### 1.4 TypeScript Rules (BDR-003)

Policies are written as TypeScript functions. A rule specifies:

- **Event scope** — which event type(s) it applies to
- **Predicate** (optional) — a filter condition on event fields
- **Handler** — the function that returns a decision

Rules receive typed event fields (tool name, tool input, prompt text, session ID) without casting. A rule without a predicate fires for every event matching its scope.

### 1.5 Determinism (BDR-004)

Given identical event, active mode, session state, and rule set, the engine always returns the same decision. Rule evaluation order is stable. The engine introduces no randomness or wall-clock branching. This makes fixture-based testing reliable and audit logs reproducible.

### 1.6 Conflict Resolution by Precedence (BDR-005)

When multiple rules match the same event and disagree, the engine resolves the conflict deterministically using a fixed precedence order:

```
deny > ask > defer > block > modifyInput > context > allow > noop
```

The precedence order is configurable; the above is the default. Conflicts are resolved silently — no error is thrown.

### 1.7 Async Rules and Timeouts (BDR-006)

Rules may perform asynchronous operations (external API calls, file system reads, subprocess invocations). Each rule has a configurable per-rule timeout in milliseconds. A rule that exceeds its timeout does not hang the engine — the configured failure policy applies. Timed-out rules never produce unhandled promise rejections.

### 1.8 Session State (BDR-007)

The engine maintains mutable session state that persists across all events within a session. Rules can read, write, merge, and append to named state keys. State from session A is never visible in session B. Rule authors do not manage storage directly — the engine handles persistence.

**Common state keys tracked automatically:**
- Which source files were edited
- Whether tests ran and whether they passed
- The active SDLC mode and whether it is locked
- Subagent and task lifecycle history

### 1.9 Dynamic Fact Providers (BDR-008)

Rules can query **named fact providers** to obtain runtime context that cannot be inferred from the event payload alone. Examples: detected package manager, nearest test file, git branch protection status, worktree cleanliness.

Fact providers are:
- Registered at configuration time
- Resolved lazily during evaluation
- Cacheable per-event or per-session
- Failure-safe: a broken provider applies the configured failure policy without crashing the engine

### 1.10 Explain Mode (BDR-009)

When explain mode is enabled, each evaluation response includes:

- The active SDLC mode at evaluation time
- Every rule that matched and the decision it produced
- Every fact that was accessed
- The final resolved decision and which rule produced it

This is the primary debugging mechanism for diagnosing unexpected allow or deny decisions.

### 1.11 Sensitive Data Redaction (BDR-010)

Before any event data is written to logs or injected into the agent as context, the engine redacts:

- API keys, tokens, and private key material matching configured patterns
- Large tool responses truncated to prevent unbounded log growth

**Important:** Redaction applies only to log output and injected context. Rule evaluation always receives the original unredacted data.

---

## 2. Claude Adapter

The Claude Adapter is the process-level bridge between Claude Code's hook system and the Ctrl-Loop engine.

### 2.1 Reading Hook Events (BDR-011)

The adapter is invoked as a hook command by Claude Code. It reads a complete JSON object from stdin and forwards it to the engine. Malformed or empty stdin causes the adapter to exit with the runtime-error exit code — never the policy-block exit code.

### 2.2 Event Normalization (BDR-012)

The adapter converts raw Claude hook JSON into Ctrl-Loop's internal event model before evaluation:

| Claude hook field | Ctrl-Loop normalized field |
|---|---|
| `tool_name`, `tool_input` | `event.tool.name`, `event.tool.input` |
| `hook_event_name: PreToolUse` | `kind: "tool"`, `phase: "pre"` |
| `last_assistant_message` | `event.lastAssistantMessage` |
| All fields | `event.raw` (preserved verbatim) |

Unknown event types normalize without throwing; the raw payload is preserved.

### 2.3 Structured Output (BDR-013, BDR-014)

All decisions are communicated back to Claude via `hookSpecificOutput` JSON on stdout, not via exit codes. The `permissionDecision` field maps as follows:

| Ctrl-Loop decision | `permissionDecision` | Exit code |
|---|---|---|
| `allow` | `"allow"` | 0 |
| `deny` | `"deny"` | 0 |
| `ask` | `"ask"` | 0 |
| `defer` | `"defer"` | 0 |
| `noop` | *(empty stdout)* | 0 |
| `block` (Stop event) | *(stderr only)* | 2 (configurable) |

`deny`, `ask`, and `defer` decisions include a non-empty `permissionDecisionReason`. Allow decisions do not include a reason field. The `hookEventName` in the output always matches the processed event name.

### 2.4 Input Modification (BDR-015)

A rule may return an allow decision with `updatedInput` to safely modify a tool's parameters before execution — for example, adding a timeout, injecting environment variables, normalizing paths, or enabling dry-run mode. The adapter emits `hookSpecificOutput.updatedInput` and Claude uses the modified values for the tool call.

### 2.5 Injecting Context (BDR-016)

A rule may return an allow decision with one or more context strings. The adapter joins them with double newlines and emits them as `hookSpecificOutput.additionalContext`. Claude incorporates this text into its reasoning without the action being blocked. This is the primary mechanism for just-in-time behavioral guidance — mode instructions, active constraints, or next-step suggestions.

### 2.6 Exit Code Semantics (BDR-017, BDR-018)

Three exit code categories are defined with configurable defaults:

| Category | Default | When used |
|---|---|---|
| Success | 0 | Any structured decision (allow/deny/ask/defer/noop) |
| Policy block | 2 | Stop event blocked by a `block` decision |
| Runtime error | 1 | Uncaught exception, config failure, invalid input |

Custom exit codes can be set at adapter initialization and apply consistently across all events.

### 2.7 Unknown Events (BDR-019)

Events with unrecognized `hook_event_name` values are processed without error. The adapter returns a `noop` decision (empty stdout, exit 0) and preserves the raw payload so rules can inspect it if needed. This ensures forward compatibility when Claude Code introduces new event types.

### 2.8 Agent and Subagent Context (BDR-020)

When an event originates from a spawned subagent, the normalized event includes:

- `isSubagent: true`
- `agentId` — the agent's unique identifier
- `agentType` — the type of agent
- `agentTranscriptPath` — path to the agent's transcript

Rules can condition behavior on `isSubagent` to apply different policies to subagents versus the primary agent (e.g., restricting subagents to read-only operations). Events without agent context default `isSubagent` to `false` without error.

---

## 3. SDLC Modes

Ctrl-Loop enforces software development lifecycle discipline through **modes**. The active mode determines which mode-scoped rules apply. Rules without a mode scope fire in every mode.

### 3.1 Mode System Overview (BDR-021)

| Mode | Purpose |
|---|---|
| `planning` | Understand the task; produce a plan |
| `design` | Write behavioral and architectural contracts |
| `implementation` | Write source code with TDD discipline |
| `testing` | Validate behavior; treat tests as the contract |
| `verification` | Confirm completed work; no further implementation |
| `review` | Inspect changes; no mutations |
| `release` | Gate publication actions behind checks |

The active mode is readable from session state during rule evaluation. Each mode has a unique identifier visible in explain output.

### 3.2 Planning Mode (BDR-022)

The agent can read documentation and run non-mutating commands. Implementation is blocked.

| Action | Decision |
|---|---|
| Read README, docs, BDRs, ADRs, manifests | allow |
| `git status`, `git diff` | allow |
| Write, Edit, MultiEdit any source file | deny |
| Package installs, destructive file operations | deny |
| `git reset`, `git push` | deny |

### 3.3 Design Mode (BDR-023)

The agent can produce behavioral and architectural contracts. Production source edits are blocked.

| Action | Decision |
|---|---|
| Write to BDR or ADR directories | allow |
| Write README.md | allow |
| Edit files in production source directories | deny (with message: "source edits require implementation mode") |

### 3.4 Implementation Mode (BDR-024)

The agent can write source code. On each source file edit, the engine injects context as `additionalContext` (non-blocking) identifying the nearest test file and suggesting the test-first workflow. If no test file is found, the guidance suggests creating one. The edit is never blocked by this injection.

### 3.5 Testing Mode (BDR-025)

Tests are treated as the behavioral contract. The agent may run tests and read test files freely, but cannot modify them without explicit user approval.

| Action | Decision |
|---|---|
| Read test files | allow |
| Run test commands | allow |
| Edit or write test files | ask (reason: "tests are the behavior contract") |
| Edit implementation files | allow (unless another rule blocks) |

### 3.6 Verification Mode (BDR-026)

The agent is limited to verification commands only. No writes, no source reads outside documentation paths.

| Action | Decision |
|---|---|
| Write, Edit, MultiEdit any file | deny |
| Read source files outside documentation paths | deny |
| Run tests, lint, typecheck | allow |
| `git diff`, `git status` | allow |
| Read BDRs, README | allow |

Deny reasons reference verification mode.

### 3.7 Review Mode (BDR-027)

The agent is a read-only observer. It may inspect and run diagnostics but cannot mutate the workspace or publish.

| Action | Decision |
|---|---|
| Read source and test files | allow |
| Run tests, lint, typecheck | allow |
| `git diff`, `git show` | allow |
| Write, Edit, MultiEdit any file | deny |
| `git commit`, `git push`, deploy | deny |

### 3.8 Release Mode (BDR-028)

Build, test, and lint are freely allowed. Irreversible publication actions require approval or are blocked if prerequisite checks have not passed.

| Action | Decision |
|---|---|
| Build, test, lint commands | allow |
| `git push`, `git tag`, package publish | ask (requires user approval) |
| Publish when tests have not passed | deny |
| Publish with a dirty worktree | deny |

### 3.9 Mode Switching (BDR-029)

A user can change the active mode within a session:

```
/ctrl-loop mode <mode-name>
```

Supported names: `planning`, `design`, `implementation`, `testing`, `verification`, `review`, `release`.

The engine updates session state immediately and the agent receives a confirmation message. An unrecognized mode name is silently ignored; the mode remains unchanged.

### 3.10 Mode Locking (BDR-030)

To prevent the agent from switching modes autonomously during critical phases:

```
/ctrl-loop mode lock    — prevent mode switches
/ctrl-loop mode unlock  — resume normal mode switching
```

While locked, any `/ctrl-loop mode <name>` command returns a denial message and the mode remains unchanged. The lock state persists across events in the same session.

---

## 4. Lifecycle and State Tracking

### 4.1 Code Edit Recording (BDR-031)

After every successful `Edit`, `Write`, or `MultiEdit` on a source file, the engine records in session state:

- That code was edited (`codeEdited: true`)
- The file path (appended to the edited-files list)
- Timestamp of the last edit

Documentation files (BDRs, ADRs, READMEs) are excluded — they do not require test validation.

### 4.2 Test Run Recording (BDR-032)

After every recognized test command completes, the engine records in session state:

- That tests ran (`testsRan: true`)
- Whether they passed (`testsPassed: true/false`)
- The command string and a truncated summary of stdout/stderr

Non-test Bash commands do not modify test-run state.

### 4.3 Stop Completion Enforcement (BDR-033)

When the agent signals completion via a `Stop` event, the engine enforces:

> **If code was edited this session and no test command was run, the stop is blocked.**

The block reason states that code was edited and tests must run before stopping. This uses the policy-block exit code (default 2) so the agent cannot proceed past the `Stop` hook without running tests.

Conditions for this rule to not block:
- No code was edited during the session
- At least one test command was run (pass or fail)

### 4.4 Final Message Validation on Stop (BDR-034)

When the agent stops after editing code, the engine checks the final assistant message included in the `Stop` event:

> **If the final message does not mention test status, the stop is blocked.**

The block reason states that the final answer must reference test status. A final message that mentions tests ran, passed, failed, or were not run satisfies this check. This rule is inactive when no code was edited.

### 4.5 Subagent Lifecycle Tracking (BDR-035)

On every `SubagentStart` and `SubagentStop` event, the engine appends an entry to session state with:

- Event name (`SubagentStart` / `SubagentStop`)
- Agent ID
- Agent type
- Transcript path
- Timestamp

Missing fields are handled without error. Rules can query this history during subsequent events.

### 4.6 Task Lifecycle Tracking (BDR-036)

On every `TaskCreated` and `TaskCompleted` event, the engine appends an entry to session state with:

- Event name
- Task ID
- Subject
- Timestamp

Missing fields are handled without error. Rules can condition behavior on task state — for example, requiring all created tasks to be completed before allowing a stop.

### 4.7 Policy Enforcement Under bypassPermissions (BDR-037)

When Claude Code is invoked with `permission_mode: "bypassPermissions"`, Ctrl-Loop continues to enforce all configured policies without modification. In this mode, Ctrl-Loop is the only active policy boundary. The engine may inject context via `additionalContext` noting this. No rule automatically relaxes its behavior based on the permission mode value.

### 4.8 Large Tool Response Handling (BDR-038)

Tool responses (especially from `WebFetch` and `Bash`) that exceed the configured maximum field length are truncated before being stored in session state or written to logs. Truncated fields include a visible marker (e.g., `[truncated]`). The truncation threshold is configurable. Truncation does not affect rule evaluation — rules receive the full response.

---

## 5. Integration

### 5.1 Third-Party Libraries in Rules (BDR-039)

Rule handlers can import any TypeScript library available in the project's dependencies. The engine imposes no restriction. Errors thrown by third-party libraries are handled by the rule's configured error policy — they do not crash the engine.

### 5.2 Third-Party Model Output Validation (BDR-040)

Rules may use external LLMs or models to inform decisions. The model's output **must** be validated against a schema before being mapped to a Ctrl-Loop decision. The required validated shape includes at minimum:

```typescript
{ decision: "allow" | "ask" | "deny"; reason: string }
```

Model output that fails schema validation triggers the configured error policy. Raw model output that resembles `hookSpecificOutput` JSON fails schema validation by design — third-party models never emit raw hook control structures.

### 5.3 Preset Rules (BDR-041)

Ctrl-Loop ships with pre-built rule bundles for common policies:

| Preset | What it enforces |
|---|---|
| `dangerous-shell` | Denies `rm -rf /` and remote pipe-to-shell patterns |
| `generated-file` | Denies writes to recognized generated file paths |
| `git-safety` | Guards destructive git operations |
| `secret-detection` | Flags secret patterns in tool inputs |

Presets are composable: they evaluate alongside custom rules using the same precedence mechanism. A custom deny rule overrides a preset ask rule for the same event.

### 5.4 Project-Specific Overrides (BDR-042)

The configuration file is the extension point for project-specific policy. Projects can:

- Import any subset of presets
- Add inline custom rules
- Combine presets and custom rules in any combination

Custom rules participate in the same precedence resolution as presets. A custom deny for test file edits overrides a preset ask for the same event.

### 5.5 Fixture-Based Policy Testing (BDR-043)

The engine exposes a method that accepts a normalized event and returns a decision — synchronously or as a promise. This allows policy rules to be tested in a standard test runner without running Claude Code.

**Pattern:**
1. Capture real event payloads from live Claude sessions
2. Save them as JSON fixtures
3. Submit them to the engine's `process` method in tests
4. Assert on `decision.kind` and `decision.reason`

Fixture events produce the same decisions they would in a live session, making this a reliable regression test mechanism for policy changes.

### 5.6 Debug Verbosity Logging (BDR-044)

An operator can configure a debug verbosity level so that the engine writes diagnostic log files to a `.ctrl-loop/` directory, enabling inspection of evaluation activity after the fact without modifying a live session.

**Verbosity levels:**

| Level | What is logged |
|---|---|
| `off` | Nothing — no files written, no directory created |
| `info` | Event type and final policy decision |
| `debug` | Event type, all facts evaluated, each condition result, and final policy decision |

Each higher level is a strict superset of the level below it. If the `.ctrl-loop/` directory does not exist when logging first triggers, the engine creates it automatically.

### 5.7 Fluent Rule Builder (BDR-045)

Rules can be defined through a chainable builder API that compiles into a `RuleDefinition` accepted by the engine.

```typescript
rule("my-rule")
  .on("PreToolUse")
  .tool("Bash")
  .mode("implementation")
  .when(({ event }) => event.tool.input.command.startsWith("rm"))
  .then(({ deny }) => deny("Destructive command blocked in implementation mode"))
```

**Builder methods:**

| Method | Effect |
|---|---|
| `.on(...eventKinds)` | Scope to one or more event kinds |
| `.tool(...names)` / `.tools(...names)` | Filter by tool name (additive) |
| `.mode(...modes)` | Filter by active SDLC mode |
| `.when(predicate)` | Add a custom boolean predicate (multiple calls accumulate; all must pass) |
| `.paths(...globs)` | Filter by file path glob patterns (see BDR-046) |
| `.excludePaths(...globs)` | Exclude paths matching any pattern |
| `.description(text)` | Set a human-readable rule description |
| `.timeout(ms)` | Set the per-rule async timeout |
| `.onTimeout(policy)` | Set the timeout failure policy |
| `.then(handler)` | Compile to a `RuleDefinition` (terminal) |

The handler receives decision factory functions (`deny`, `ask`, `defer`, `block`, `allow`, `context`, `modifyInput`, `noop`) instead of constructing decision objects directly. `allow(context(...lines))` produces an allow decision with the provided lines attached as `additionalContext`. Events that fail any filter produce no decision — the builder never throws.

### 5.8 Glob Path Matching (BDR-046)

`.paths()` and `.excludePaths()` match against the file path in the tool input using glob patterns with the following semantics:

| Pattern element | Matches |
|---|---|
| Literal | Exact path only |
| `*` | Any characters within one path segment (does not cross `/`) |
| `**` | Any characters across one or more segments (crosses `/`) |
| `?` | Exactly one non-separator character |

**Evaluation rules:**

- `.paths()` patterns are OR-evaluated — any match passes the filter.
- `.excludePaths()` patterns are OR-evaluated — any match excludes the path.
- When both are set, a path must match a `.paths()` pattern **and** must not match any `.excludePaths()` pattern.
- Windows backslash separators are normalized to `/` before matching.
- When the tool event carries no file path, `.paths()` filters cause the rule to produce no decision.

**Examples:**

| Pattern | Matches | Does not match |
|---|---|---|
| `src/*.ts` | `src/auth.ts` | `src/nested/auth.ts` |
| `src/**/*.ts` | `src/nested/auth.ts` | — |
| `tests/**` | `tests/auth.test.ts`, `tests/nested/auth.test.ts` | — |
| `**/*.test.*` | `auth.test.ts`, `src/auth.test.ts`, `tests/nested/auth.test.ts` | — |

---

## Decision Reference

### Precedence Order (default)

```
deny > ask > defer > block > modifyInput > context > allow > noop
```

### Structured Output Fields

| Field | Type | Present when |
|---|---|---|
| `permissionDecision` | `"allow" \| "deny" \| "ask" \| "defer"` | Any decision except noop/block |
| `permissionDecisionReason` | `string` | `deny`, `ask`, `defer` |
| `updatedInput` | `object` | Allow with modified tool input |
| `additionalContext` | `string` | Allow with injected guidance |
| `hookEventName` | `string` | Always |

### Exit Code Defaults

| Scenario | Exit code |
|---|---|
| Any structured decision (allow/deny/ask/defer/noop) | 0 |
| Stop event blocked by policy | 2 |
| Runtime error (crash, config failure, bad input) | 1 |

---

## BDR Index

| ID | Title | Category |
|---|---|---|
| BDR-001 | Ctrl-Loop Processes Normalized Agent Events | Core Runtime |
| BDR-002 | Ctrl-Loop Preserves Raw Runtime Payloads | Core Runtime |
| BDR-003 | Ctrl-Loop Supports TypeScript Rules | Core Runtime |
| BDR-004 | Ctrl-Loop Evaluates Rules Deterministically | Core Runtime |
| BDR-005 | Ctrl-Loop Resolves Conflicting Decisions by Precedence | Core Runtime |
| BDR-006 | Ctrl-Loop Supports Async Rules with Timeouts | Core Runtime |
| BDR-007 | Ctrl-Loop Supports Session State Across Events | Core Runtime |
| BDR-008 | Ctrl-Loop Supports Dynamic Fact Providers | Core Runtime |
| BDR-009 | Ctrl-Loop Explains Policy Evaluation | Core Runtime |
| BDR-010 | Ctrl-Loop Redacts Sensitive Data | Core Runtime |
| BDR-011 | Claude Adapter Reads Hook JSON from stdin | Claude Adapter |
| BDR-012 | Claude Adapter Normalizes Claude Hook Events | Claude Adapter |
| BDR-013 | Claude Adapter Emits hookSpecificOutput | Claude Adapter |
| BDR-014 | Claude Adapter Supports Structured Deny, Ask, Defer, Allow | Claude Adapter |
| BDR-015 | Claude Adapter Supports updatedInput | Claude Adapter |
| BDR-016 | Claude Adapter Supports additionalContext | Claude Adapter |
| BDR-017 | Claude Adapter Separates Policy Blocks from Runtime Errors | Claude Adapter |
| BDR-018 | Claude Adapter Applies Configurable Exit Codes | Claude Adapter |
| BDR-019 | Claude Adapter Handles Unknown Claude Events Safely | Claude Adapter |
| BDR-020 | Claude Adapter Preserves Agent and Subagent Context | Claude Adapter |
| BDR-021 | Ctrl-Loop Supports Active SDLC Modes | SDLC Modes |
| BDR-022 | Planning Mode Blocks Implementation | SDLC Modes |
| BDR-023 | Design Mode Allows Contract Documents but Blocks Source Edits | SDLC Modes |
| BDR-024 | Implementation Mode Injects TDD Guidance | SDLC Modes |
| BDR-025 | Testing Mode Protects Tests from Unapproved Edits | SDLC Modes |
| BDR-026 | Verification Mode Prevents Continued Implementation | SDLC Modes |
| BDR-027 | Review Mode Allows Inspection but Blocks Mutation | SDLC Modes |
| BDR-028 | Release Mode Gates Publication Actions | SDLC Modes |
| BDR-029 | Ctrl-Loop Supports Explicit Mode Switching | SDLC Modes |
| BDR-030 | Ctrl-Loop Supports Mode Locking | SDLC Modes |
| BDR-031 | Ctrl-Loop Records Code Edits from PostToolUse Events | Lifecycle and State |
| BDR-032 | Ctrl-Loop Records Test Runs from Bash Tool Results | Lifecycle and State |
| BDR-033 | Ctrl-Loop Enforces Stop Completion Criteria | Lifecycle and State |
| BDR-034 | Ctrl-Loop Evaluates Final Assistant Message on Stop | Lifecycle and State |
| BDR-035 | Ctrl-Loop Records Subagent Lifecycle Events | Lifecycle and State |
| BDR-036 | Ctrl-Loop Records Task Lifecycle Events | Lifecycle and State |
| BDR-037 | Ctrl-Loop Applies Policy Under bypassPermissions | Lifecycle and State |
| BDR-038 | Ctrl-Loop Handles Large Tool Responses Safely | Lifecycle and State |
| BDR-039 | Ctrl-Loop Allows Third-Party TypeScript Libraries in Rules | Integration |
| BDR-040 | Ctrl-Loop Validates Third-Party Model Outputs Before Decisions | Integration |
| BDR-041 | Ctrl-Loop Supports Preset Rules | Integration |
| BDR-042 | Ctrl-Loop Supports Project-Specific Overrides | Integration |
| BDR-043 | Ctrl-Loop Supports Fixture-Based Policy Tests | Integration |
| BDR-044 | Ctrl-Loop Supports Debug Verbosity Logging | Integration |
| BDR-045 | Ctrl-Loop Supports Fluent Rule Builder | Integration |
| BDR-046 | Ctrl-Loop Matches Rule Paths with Glob Patterns | Integration |
