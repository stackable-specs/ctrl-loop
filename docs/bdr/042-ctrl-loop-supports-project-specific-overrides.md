# BDR-042: Ctrl-Loop Supports Project-Specific Overrides

## Status

Proposed

## Behavior

Projects can define custom rules in the configuration file that extend, override, or supplement preset behaviors for their specific needs.

## Context

Preset rules cover common cases but every project has unique requirements: restricted directories, proprietary tool names, custom approval workflows, or organization-specific compliance rules. The configuration file is the extension point that makes policy project-specific.

## Acceptance Criteria

1. A custom rule in the configuration is evaluated alongside preset rules.
2. A custom rule that produces a higher-precedence decision than a preset rule takes effect for the same event.
3. Preset rules can be used without modification or omitted entirely in favor of custom rules.
4. The configuration can include both preset imports and inline custom rules in any combination.

## Verification

**Scenario 1 — Custom rule overrides preset**
- Given a preset that returns ask for test file edits and a custom rule that returns deny for test file edits
- When a test file edit event is submitted
- Then the deny decision takes effect (deny has higher precedence than ask)

**Scenario 2 — Custom rule added to preset set**
- Given a preset rule set plus one custom deny rule for a project-specific path
- When an event matching the custom rule fires
- Then the custom deny is returned

**Scenario 3 — Preset omitted in favor of custom rules**
- Given a configuration with only custom rules and no presets
- When events are submitted
- Then only the custom rules are evaluated
