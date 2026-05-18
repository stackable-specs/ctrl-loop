import { describe, expect, test } from "bun:test";
import { Engine } from "./engine.js";
import { createEmptySession } from "./session.js";
import type { Decision, NormalizedEvent, RuleDefinition } from "./types.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeEvent(overrides: Partial<NormalizedEvent> = {}): NormalizedEvent {
  return {
    kind: "PreToolUse",
    sessionId: "sess-test",
    tool: {
      name: "Bash",
      input: { command: "echo hello" },
      response: undefined,
      phase: "pre",
    },
    lastAssistantMessage: undefined,
    isSubagent: false,
    agentId: undefined,
    agentType: undefined,
    agentTranscriptPath: undefined,
    raw: {},
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("Engine.process", () => {
  test("returns noop when no rules are configured", async () => {
    const engine = new Engine({ rules: [] });
    const session = createEmptySession("sess-test");
    const decision = await engine.process(makeEvent(), session);
    expect(decision.kind).toBe("noop");
  });

  test("returns noop when no rule produces a decision", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "passive",
        handler: () => undefined,
      },
    ];
    const engine = new Engine({ rules });
    const session = createEmptySession("sess-test");
    const decision = await engine.process(makeEvent(), session);
    expect(decision.kind).toBe("noop");
  });

  test("returns the single rule decision when only one rule matches", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "allow-all",
        handler: () => ({ kind: "allow" }) satisfies Decision,
      },
    ];
    const engine = new Engine({ rules });
    const session = createEmptySession("sess-test");
    const decision = await engine.process(makeEvent(), session);
    expect(decision.kind).toBe("allow");
  });

  test("resolves deny over allow by precedence", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "allow-all",
        handler: () => ({ kind: "allow" }) satisfies Decision,
      },
      {
        id: "deny-bash",
        handler: () => ({ kind: "deny", reason: "no bash" }) satisfies Decision,
      },
    ];
    const engine = new Engine({ rules });
    const session = createEmptySession("sess-test");
    const decision = await engine.process(makeEvent(), session);
    expect(decision.kind).toBe("deny");
  });

  test("scopes rules to matching event kinds", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "deny-stop",
        events: ["Stop"],
        handler: () => ({ kind: "deny", reason: "halt" }) satisfies Decision,
      },
    ];
    const engine = new Engine({ rules });
    const session = createEmptySession("sess-test");

    // PreToolUse should not trigger the Stop-scoped rule
    const decision = await engine.process(makeEvent({ kind: "PreToolUse" }), session);
    expect(decision.kind).toBe("noop");

    // Stop should trigger the rule
    const stopDecision = await engine.process(makeEvent({ kind: "Stop" }), session);
    expect(stopDecision.kind).toBe("deny");
  });

  test("handles async rules correctly", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "async-deny",
        handler: async () => {
          await new Promise<void>((resolve) => setTimeout(resolve, 10));
          return { kind: "deny", reason: "async denial" } satisfies Decision;
        },
      },
    ];
    const engine = new Engine({ rules });
    const session = createEmptySession("sess-test");
    const decision = await engine.process(makeEvent(), session);
    expect(decision.kind).toBe("deny");
  });

  test("applies noop on timeout by default", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "slow-rule",
        timeoutMs: 50,
        handler: async () => {
          await new Promise<void>((resolve) => setTimeout(resolve, 200));
          return { kind: "deny", reason: "too slow" } satisfies Decision;
        },
      },
    ];
    const engine = new Engine({ rules });
    const session = createEmptySession("sess-test");
    const decision = await engine.process(makeEvent(), session);
    expect(decision.kind).toBe("noop");
  });

  test("applies deny on timeout when onTimeout is 'deny'", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "slow-rule",
        timeoutMs: 50,
        onTimeout: "deny",
        handler: async () => {
          await new Promise<void>((resolve) => setTimeout(resolve, 200));
          return { kind: "allow" } satisfies Decision;
        },
      },
    ];
    const engine = new Engine({ rules });
    const session = createEmptySession("sess-test");
    const decision = await engine.process(makeEvent(), session);
    expect(decision.kind).toBe("deny");
  });

  test("rules that throw are treated as noop", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "crashing-rule",
        handler: () => {
          throw new Error("rule crashed");
        },
      },
      {
        id: "allow-all",
        handler: () => ({ kind: "allow" }) satisfies Decision,
      },
    ];
    const engine = new Engine({ rules });
    const session = createEmptySession("sess-test");
    const decision = await engine.process(makeEvent(), session);
    // crashing rule produces no opinion, allow-all wins
    expect(decision.kind).toBe("allow");
  });

  test("can read facts from registered fact providers", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "fact-based",
        handler: async (_event, _session, facts) => {
          const value = await facts.get("myFact");
          if (value === "forbidden") {
            return { kind: "deny", reason: "fact said no" };
          }
          return { kind: "allow" };
        },
      },
    ];

    const engine = new Engine({
      rules,
      factProviders: [
        {
          name: "myFact",
          scope: "event",
          provider: () => "forbidden",
        },
      ],
    });

    const session = createEmptySession("sess-test");
    const decision = await engine.process(makeEvent(), session);
    expect(decision.kind).toBe("deny");
  });

  test("unknown fact provider returns undefined", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "unknown-fact",
        handler: async (_event, _session, facts) => {
          const value = await facts.get("nonExistentFact");
          return value === undefined ? { kind: "allow" } : { kind: "deny", reason: "unexpected" };
        },
      },
    ];

    const engine = new Engine({ rules });
    const session = createEmptySession("sess-test");
    const decision = await engine.process(makeEvent(), session);
    expect(decision.kind).toBe("allow");
  });

  test("processes Unknown event kind without crashing", async () => {
    const engine = new Engine({ rules: [] });
    const session = createEmptySession("sess-test");
    const decision = await engine.process(makeEvent({ kind: "Unknown" }), session);
    expect(decision.kind).toBe("noop");
  });
});
