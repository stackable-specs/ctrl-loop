# BDR-037: Ctrl-Loop Applies Policy Under bypassPermissions

## Status

Proposed

## Behavior

When the agent runtime is operating in bypass-permissions mode, the engine continues to enforce its configured policies without modification.

## Context

Claude Code may be invoked with `bypassPermissions`, which disables its native permission prompts. In this mode, Ctrl-Loop is the only active policy boundary. Real captured event logs confirm `permission_mode: "bypassPermissions"` appears in events, so the engine must not relax enforcement or assume another layer is protecting the workspace.

## Acceptance Criteria

1. Rules configured to deny or ask for specific actions produce the same decisions regardless of whether `permissionMode` is `bypassPermissions`.
2. When `bypassPermissions` is detected, the engine may inject context noting that Ctrl-Loop policies are the active safety boundary.
3. No rule automatically relaxes its behavior based solely on the permission mode value.

## Verification

**Scenario 1 — Deny rule unaffected by bypassPermissions**
- Given a rule that denies Edit events in planning mode
- And the event's permission mode is `bypassPermissions`
- When an Edit event in planning mode is submitted
- Then the engine returns a deny decision

**Scenario 2 — Context injected for bypassPermissions**
- Given the event's permission mode is `bypassPermissions`
- When a UserPromptSubmit event is processed
- Then the response may include context noting Ctrl-Loop policies are the active safety boundary

**Scenario 3 — Allow rule also unaffected**
- Given a rule that allows Read events unconditionally
- And the event's permission mode is `bypassPermissions`
- When a Read event is submitted
- Then the engine returns an allow decision as configured
