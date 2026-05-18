# BDR-041: Ctrl-Loop Supports Preset Rules

## Status

Proposed

## Behavior

Users can import pre-built rule bundles for common policies — dangerous shell blocking, generated file protection, git safety, and secret detection — and include them in their policy configuration.

## Context

Most projects share common safety requirements. Shipping presets reduces boilerplate and lets teams adopt a safe baseline without authoring every rule from scratch. Presets must be composable with custom rules without conflict.

## Acceptance Criteria

1. A preset rule included in the policy configuration is evaluated during event processing alongside custom rules.
2. The dangerous-shell preset denies `rm -rf /` and commands that pipe remote content to a shell.
3. The generated-file preset denies writes to recognized generated file paths.
4. Preset rules and custom rules are evaluated using the same precedence mechanism, so a custom deny rule overrides a preset ask rule for the same event.

## Verification

**Scenario 1 — Dangerous shell preset blocks rm -rf /**
- Given the dangerous-shell preset is included in the configuration
- When a Bash event with `rm -rf /` is submitted
- Then the engine returns a deny decision

**Scenario 2 — Generated file preset blocks write**
- Given the generated-file preset is included in the configuration
- When a Write event for a file in a recognized generated file path is submitted
- Then the engine returns a deny decision

**Scenario 3 — Preset and custom rule coexist**
- Given the dangerous-shell preset and a custom deny rule for a project-specific path are both included
- When events matching each rule are submitted separately
- Then each produces its expected decision independently
