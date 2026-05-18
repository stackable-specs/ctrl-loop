import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";
import { DEFAULT_PRECEDENCE, rankOf, resolveDecisions } from "./precedence.js";
import type { Decision, DecisionKind } from "./types.js";

// ---------------------------------------------------------------------------
// Unit tests
// ---------------------------------------------------------------------------

describe("rankOf", () => {
  test("deny has rank 0 (highest precedence)", () => {
    expect(rankOf("deny", DEFAULT_PRECEDENCE)).toBe(0);
  });

  test("noop has the lowest rank", () => {
    const noopRank = rankOf("noop", DEFAULT_PRECEDENCE);
    for (const kind of DEFAULT_PRECEDENCE) {
      expect(rankOf(kind, DEFAULT_PRECEDENCE)).toBeLessThanOrEqual(noopRank);
    }
  });

  test("all DEFAULT_PRECEDENCE kinds have a finite rank", () => {
    for (const kind of DEFAULT_PRECEDENCE) {
      expect(rankOf(kind, DEFAULT_PRECEDENCE)).toBeLessThan(DEFAULT_PRECEDENCE.length);
    }
  });
});

describe("resolveDecisions", () => {
  test("returns noop when given an empty array", () => {
    expect(resolveDecisions([])).toEqual({ kind: "noop" });
  });

  test("returns the single decision when given one element", () => {
    const decision: Decision = { kind: "allow" };
    expect(resolveDecisions([decision])).toEqual(decision);
  });

  test("deny beats allow", () => {
    const decisions: Decision[] = [{ kind: "allow" }, { kind: "deny", reason: "blocked" }];
    expect(resolveDecisions(decisions).kind).toBe("deny");
  });

  test("deny beats every other kind", () => {
    const others: Decision[] = [
      { kind: "allow" },
      { kind: "ask", reason: "need approval" },
      { kind: "defer", reason: "defer me" },
      { kind: "block", reason: "halt" },
      { kind: "noop" },
      { kind: "context", contextLines: ["hint"] },
      { kind: "modifyInput", updatedInput: {} },
    ];
    for (const other of others) {
      const result = resolveDecisions([other, { kind: "deny", reason: "blocked" }]);
      expect(result.kind).toBe("deny");
    }
  });

  test("ask beats allow", () => {
    const decisions: Decision[] = [{ kind: "allow" }, { kind: "ask", reason: "need approval" }];
    expect(resolveDecisions(decisions).kind).toBe("ask");
  });

  test("first deny wins when multiple denies exist (stable ordering)", () => {
    const decisions: Decision[] = [
      { kind: "deny", reason: "first" },
      { kind: "deny", reason: "second" },
    ];
    const result = resolveDecisions(decisions);
    expect(result.kind).toBe("deny");
    if (result.kind === "deny") {
      expect(result.reason).toBe("first");
    }
  });

  test("uses custom precedence when provided", () => {
    const customPrecedence: DecisionKind[] = ["allow", "deny", "noop"];
    const decisions: Decision[] = [{ kind: "deny", reason: "blocked" }, { kind: "allow" }];
    // In custom precedence, allow beats deny
    expect(resolveDecisions(decisions, customPrecedence).kind).toBe("allow");
  });
});

// ---------------------------------------------------------------------------
// Property-based tests
// ---------------------------------------------------------------------------

const decisionKindArb = fc.constantFrom<DecisionKind>(
  "deny",
  "ask",
  "defer",
  "block",
  "modifyInput",
  "context",
  "allow",
  "noop",
);

const decisionArb: fc.Arbitrary<Decision> = decisionKindArb.chain(
  (kind): fc.Arbitrary<Decision> => {
    switch (kind) {
      case "deny":
        return fc.string().map((reason): Decision => ({ kind: "deny", reason }));
      case "ask":
        return fc.string().map((reason): Decision => ({ kind: "ask", reason }));
      case "defer":
        return fc.string().map((reason): Decision => ({ kind: "defer", reason }));
      case "block":
        return fc.string().map((reason): Decision => ({ kind: "block", reason }));
      case "allow":
        return fc.constant({ kind: "allow" } satisfies Decision);
      case "noop":
        return fc.constant({ kind: "noop" } satisfies Decision);
      case "modifyInput":
        return fc.constant({ kind: "modifyInput", updatedInput: {} } satisfies Decision);
      case "context":
        return fc
          .array(fc.string())
          .map((contextLines): Decision => ({ kind: "context", contextLines }));
      default: {
        const _exhaustive: never = kind;
        return _exhaustive;
      }
    }
  },
);

describe("property-based: resolveDecisions", () => {
  test("total ordering: result kind is always in DEFAULT_PRECEDENCE", () => {
    fc.assert(
      fc.property(fc.array(decisionArb, { minLength: 0, maxLength: 20 }), (decisions) => {
        const result = resolveDecisions(decisions);
        return DEFAULT_PRECEDENCE.includes(result.kind);
      }),
    );
  });

  test("winner invariant: result is at least as high precedence as any input decision", () => {
    fc.assert(
      fc.property(fc.array(decisionArb, { minLength: 1, maxLength: 20 }), (decisions) => {
        const result = resolveDecisions(decisions);
        const resultRank = rankOf(result.kind, DEFAULT_PRECEDENCE);
        return decisions.every((d) => rankOf(d.kind, DEFAULT_PRECEDENCE) >= resultRank);
      }),
    );
  });

  test("determinism: same decisions array always produces same result kind", () => {
    fc.assert(
      fc.property(fc.array(decisionArb, { minLength: 0, maxLength: 20 }), (decisions) => {
        const result1 = resolveDecisions(decisions);
        const result2 = resolveDecisions(decisions);
        return result1.kind === result2.kind;
      }),
    );
  });

  test("idempotent: resolving a single-element array returns its kind", () => {
    fc.assert(
      fc.property(decisionArb, (decision) => {
        const result = resolveDecisions([decision]);
        return result.kind === decision.kind;
      }),
    );
  });
});
