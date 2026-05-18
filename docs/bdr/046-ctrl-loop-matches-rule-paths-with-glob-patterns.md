# BDR-046: Ctrl-Loop Matches Rule Paths with Glob Patterns

## Status

Proposed

## Behavior

Rules declared with `.paths()` or `.excludePaths()` match the file path in the tool input against glob patterns, where `**` crosses path separators, `*` matches any characters within a single segment, and `?` matches any single non-separator character.

## Context

Path-based filtering is the primary way rules target test files, generated files, documentation directories, and source trees. The semantics of `*` vs `**` are the most common source of unexpected filter behavior: `src/*.ts` silently fails to match `src/nested/auth.ts`, while `src/**/*.ts` correctly matches it. Specifying these semantics as a BDR makes the contract explicit and testable independently of any rule logic.

## Acceptance Criteria

1. A pattern with no wildcards matches only the exact path.
2. `*` matches any sequence of characters within a single path segment; it does not match a `/` separator.
3. `**` matches any sequence of characters across one or more path segments, including `/` separators.
4. `**` followed by `/` matches zero or more path segments, so `tests/**` matches both `tests/auth.ts` and `tests/nested/auth.ts`.
5. `?` matches exactly one character that is not a `/` separator.
6. Patterns in `.paths()` are OR-evaluated: a path matching any pattern passes the filter.
7. Patterns in `.excludePaths()` are OR-evaluated: a path matching any pattern is excluded.
8. When both `.paths()` and `.excludePaths()` are set, a path must match a `.paths()` pattern and must not match any `.excludePaths()` pattern for the handler to be invoked.
9. Windows-style backslash path separators are normalized to `/` before matching.
10. When a tool event carries no file path in its input, `.paths()` filters cause the rule to produce no decision.

## Verification

**Scenario 1 — Literal match**
- Given a rule with `.paths("src/index.ts")`
- When a tool event for `src/index.ts` is processed
- Then the rule is evaluated

**Scenario 2 — * does not cross segments**
- Given a rule with `.paths("src/*.ts")`
- When a tool event for `src/nested/auth.ts` is processed
- Then the rule produces no decision

**Scenario 3 — ** crosses segments**
- Given a rule with `.paths("tests/**")`
- When tool events for `tests/auth.test.ts` and `tests/nested/auth.test.ts` are processed
- Then both events are passed to the rule handler

**Scenario 4 — **/*.test.* matches test files at any depth**
- Given a rule with `.paths("**/*.test.*")`
- When tool events for `auth.test.ts`, `src/auth.test.ts`, and `tests/nested/auth.test.ts` are processed
- Then all three events are passed to the rule handler

**Scenario 5 — excludePaths suppresses matching paths**
- Given a rule with `.paths("src/**").excludePaths("src/generated/**")`
- When a tool event for `src/generated/types.ts` is processed
- Then the rule produces no decision
- When a tool event for `src/auth.ts` is processed
- Then the rule is evaluated

**Scenario 6 — No file path in event skips paths filter**
- Given a rule with `.paths("tests/**")`
- When a Bash tool event with no `file_path` in the tool input is processed
- Then the rule produces no decision

**Scenario 7 — Backslash separators are normalized**
- Given a rule with `.paths("src/*.ts")`
- When a tool event with path `src\auth.ts` (Windows-style) is processed
- Then the rule is evaluated as if the path were `src/auth.ts`
