# BDR-040: Ctrl-Loop Validates Third-Party Model Outputs Before Decisions

## Status

Proposed

## Behavior

When a rule uses a third-party LLM or model to inform a decision, the model's output must be validated against a defined schema before being mapped to a Ctrl-Loop decision.

## Context

LLM outputs are unstructured and unpredictable. Passing raw model output directly to hook control would allow prompt injection or malformed JSON to produce arbitrary agent behavior. The validated intermediate shape must include at minimum: a decision value (allow/ask/deny) and a reason. Third-party models must never emit raw hook JSON.

## Acceptance Criteria

1. A rule that validates model output against a schema before returning a decision is a supported pattern.
2. Model output that fails schema validation causes the rule to apply its configured error policy, not crash.
3. The validated shape used for decision mapping includes at minimum a decision field and a reason field.
4. A validated deny decision from a model output produces a deny result with the model's reason.

## Verification

**Scenario 1 — Validated model output produces correct decision**
- Given a model that returns output matching `{ decision: "deny", reason: "Risk detected" }` and the schema validates it
- When the rule maps it to a Ctrl-Loop decision
- Then the engine returns a deny decision with the reason "Risk detected"

**Scenario 2 — Invalid model output handled by error policy**
- Given a model that returns output that fails schema validation
- When the rule attempts to process the result
- Then the rule applies its configured error policy without crashing the engine

**Scenario 3 — Raw model output cannot bypass hook control**
- Given a model that outputs a string resembling raw hookSpecificOutput JSON
- When the rule validates the output against the required schema
- Then the raw string fails validation and the error policy applies
