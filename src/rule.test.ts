import { describe, expect, test } from "bun:test";
import { Engine } from "./engine.js";
import { rule, matchesGlob } from "./rule.js";
import { createEmptySession } from "./session.js";
import type { Decision, NormalizedEvent, SessionState } from "./types.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeEvent(overrides: Partial<NormalizedEvent> = {}): NormalizedEvent {
  return {
    kind: "PreToolUse",
    sessionId: "sess-rule-test",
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

function makeSession(overrides: Partial<SessionState> = {}): SessionState {
  return { ...createEmptySession("sess-rule-test"), ...overrides };
}

async function evaluate(
  def: ReturnType<typeof rule>["then"] extends (...args: never[]) => infer R ? R : never,
  event = makeEvent(),
  session = makeSession(),
): Promise<Decision> {
  const engine = new Engine({ rules: [def] });
  return engine.process(event, session);
}

// ---------------------------------------------------------------------------
// Glob matching
// ---------------------------------------------------------------------------

describe("matchesGlob", () => {
  test("matches literal paths", () => {
    expect(matchesGlob("src/index.ts", "src/index.ts")).toBe(true);
    expect(matchesGlob("src/index.ts", "src/other.ts")).toBe(false);
  });

  test("* matches any non-separator characters in a segment", () => {
    expect(matchesGlob("src/index.ts", "src/*.ts")).toBe(true);
    expect(matchesGlob("src/nested/index.ts", "src/*.ts")).toBe(false);
  });

  test("** matches across path separators", () => {
    expect(matchesGlob("tests/auth.test.ts", "tests/**")).toBe(true);
    expect(matchesGlob("tests/nested/auth.test.ts", "tests/**")).toBe(true);
    expect(matchesGlob("src/tests/auth.test.ts", "tests/**")).toBe(false);
  });

  test("**/*.test.ts matches test files at any depth", () => {
    expect(matchesGlob("auth.test.ts", "**/*.test.ts")).toBe(true);
    expect(matchesGlob("src/auth.test.ts", "**/*.test.ts")).toBe(true);
    expect(matchesGlob("tests/nested/auth.test.ts", "**/*.test.ts")).toBe(true);
    expect(matchesGlob("src/auth.ts", "**/*.test.ts")).toBe(false);
  });

  test("**/*.test.* matches test files with any extension", () => {
    expect(matchesGlob("src/auth.test.ts", "**/*.test.*")).toBe(true);
    expect(matchesGlob("src/auth.test.js", "**/*.test.*")).toBe(true);
    expect(matchesGlob("src/auth.ts", "**/*.test.*")).toBe(false);
  });

  test("**/*.spec.* matches spec files", () => {
    expect(matchesGlob("src/auth.spec.ts", "**/*.spec.*")).toBe(true);
    expect(matchesGlob("tests/auth.spec.js", "**/*.spec.*")).toBe(true);
  });

  test("docs/bdr/** matches nested docs", () => {
    expect(matchesGlob("docs/bdr/001-behavior.md", "docs/bdr/**")).toBe(true);
    expect(matchesGlob("docs/adr/001-decision.md", "docs/bdr/**")).toBe(false);
  });

  test("? matches exactly one non-separator character", () => {
    expect(matchesGlob("src/a.ts", "src/?.ts")).toBe(true);
    expect(matchesGlob("src/ab.ts", "src/?.ts")).toBe(false);
  });

  test("normalizes Windows-style backslash separators", () => {
    expect(matchesGlob("src\\auth.test.ts", "src/*.test.ts")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Rule builder — basic shape
// ---------------------------------------------------------------------------

describe("rule builder — RuleDefinition shape", () => {
  test("then() produces a RuleDefinition with the given id", () => {
    const def = rule("my-rule").then(({ noop }) => noop());
    expect(def.id).toBe("my-rule");
  });

  test("description() sets the description field", () => {
    const def = rule("r").description("Some rule").then(({ noop }) => noop());
    expect(def.description).toBe("Some rule");
  });

  test("on() populates events on the RuleDefinition", () => {
    const def = rule("r").on("PreToolUse", "Stop").then(({ noop }) => noop());
    expect(def.events).toEqual(["PreToolUse", "Stop"]);
  });

  test("timeout() sets timeoutMs", () => {
    const def = rule("r").timeout(3000).then(({ noop }) => noop());
    expect(def.timeoutMs).toBe(3000);
  });

  test("onTimeout() sets the onTimeout field", () => {
    const def = rule("r").onTimeout("deny").then(({ noop }) => noop());
    expect(def.onTimeout).toBe("deny");
  });

  test("omits optional fields when not set", () => {
    const def = rule("minimal").then(({ noop }) => noop());
    expect(def.description).toBeUndefined();
    expect(def.events).toBeUndefined();
    expect(def.timeoutMs).toBeUndefined();
    expect(def.onTimeout).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Decision factories
// ---------------------------------------------------------------------------

describe("rule builder — decision factories", () => {
  test("deny() produces a deny decision", async () => {
    const def = rule("r").then(({ deny }) => deny("not allowed"));
    const decision = await evaluate(def);
    expect(decision).toEqual({ kind: "deny", reason: "not allowed" });
  });

  test("ask() produces an ask decision", async () => {
    const def = rule("r").then(({ ask }) => ask("please confirm"));
    const decision = await evaluate(def);
    expect(decision).toEqual({ kind: "ask", reason: "please confirm" });
  });

  test("defer() produces a defer decision", async () => {
    const def = rule("r").then(({ defer }) => defer("waiting"));
    const decision = await evaluate(def);
    expect(decision).toEqual({ kind: "defer", reason: "waiting" });
  });

  test("block() produces a block decision", async () => {
    const def = rule("r").then(({ block }) => block("hard stop"));
    const decision = await evaluate(def);
    expect(decision).toEqual({ kind: "block", reason: "hard stop" });
  });

  test("allow() produces an allow decision with no context", async () => {
    const def = rule("r").then(({ allow }) => allow());
    const decision = await evaluate(def);
    expect(decision).toEqual({ kind: "allow" });
  });

  test("allow(context(...)) attaches additionalContext", async () => {
    const def = rule("r").then(({ allow, context }) =>
      allow(context("Line one.", "Line two."))
    );
    const decision = await evaluate(def);
    expect(decision).toMatchObject({
      kind: "allow",
      additionalContext: ["Line one.", "Line two."],
    });
  });

  test("context() produces a context decision", async () => {
    const def = rule("r").then(({ context }) => context("Hint one.", "Hint two."));
    const decision = await evaluate(def);
    expect(decision).toMatchObject({
      kind: "context",
      contextLines: ["Hint one.", "Hint two."],
    });
  });

  test("modifyInput() produces a modifyInput decision", async () => {
    const def = rule("r").then(({ modifyInput }) =>
      modifyInput({ command: "pnpm test", timeout: 60000 })
    );
    const decision = await evaluate(def);
    expect(decision).toMatchObject({
      kind: "modifyInput",
      updatedInput: { command: "pnpm test", timeout: 60000 },
    });
  });

  test("modifyInput() with context lines includes contextLines", async () => {
    const def = rule("r").then(({ modifyInput }) =>
      modifyInput({ command: "pnpm test" }, "Added timeout.", "CI mode enabled.")
    );
    const decision = await evaluate(def);
    expect(decision).toMatchObject({
      kind: "modifyInput",
      updatedInput: { command: "pnpm test" },
      contextLines: ["Added timeout.", "CI mode enabled."],
    });
  });

  test("noop() produces a noop decision", async () => {
    const def = rule("r").then(({ noop }) => noop());
    const decision = await evaluate(def);
    expect(decision.kind).toBe("noop");
  });

  test("returning undefined from handler yields noop", async () => {
    const def = rule("r").then(() => undefined);
    const decision = await evaluate(def);
    expect(decision.kind).toBe("noop");
  });
});

// ---------------------------------------------------------------------------
// .on() event filter
// ---------------------------------------------------------------------------

describe("rule builder — .on() filter", () => {
  test("passes through when no .on() filter is set", async () => {
    const def = rule("r").then(({ deny }) => deny("always"));
    const decision = await evaluate(def, makeEvent({ kind: "Stop" }));
    expect(decision.kind).toBe("deny");
  });

  test("passes when event matches .on() filter", async () => {
    const def = rule("r").on("PreToolUse").then(({ deny }) => deny("blocked"));
    const decision = await evaluate(def, makeEvent({ kind: "PreToolUse" }));
    expect(decision.kind).toBe("deny");
  });

  test("skips when event does not match .on() filter", async () => {
    const def = rule("r").on("Stop").then(({ deny }) => deny("blocked"));
    const decision = await evaluate(def, makeEvent({ kind: "PreToolUse" }));
    expect(decision.kind).toBe("noop");
  });
});

// ---------------------------------------------------------------------------
// .tool() / .tools() filter
// ---------------------------------------------------------------------------

describe("rule builder — .tool() / .tools() filter", () => {
  test("passes when tool name matches .tool()", async () => {
    const def = rule("r").tool("Bash").then(({ deny }) => deny("no bash"));
    const decision = await evaluate(def, makeEvent());
    expect(decision.kind).toBe("deny");
  });

  test("skips when tool name does not match .tool()", async () => {
    const def = rule("r").tool("Edit").then(({ deny }) => deny("no edit"));
    const decision = await evaluate(def, makeEvent());
    expect(decision.kind).toBe("noop");
  });

  test(".tools() accepts multiple names", async () => {
    const def = rule("r").tools("Edit", "Write", "MultiEdit").then(({ deny }) => deny("no write"));

    const editEvent = makeEvent({
      tool: { name: "Edit", input: { file_path: "src/index.ts", old_string: "a", new_string: "b" }, response: undefined, phase: "pre" },
    });
    expect((await evaluate(def, editEvent)).kind).toBe("deny");

    const bashEvent = makeEvent();
    expect((await evaluate(def, bashEvent)).kind).toBe("noop");
  });

  test(".tool() and .tools() accumulate", async () => {
    const def = rule("r").tool("Bash").tools("Edit").then(({ deny }) => deny("blocked"));

    const bashDecision = await evaluate(def, makeEvent());
    expect(bashDecision.kind).toBe("deny");

    const editEvent = makeEvent({
      tool: { name: "Edit", input: { file_path: "f.ts", old_string: "x", new_string: "y" }, response: undefined, phase: "pre" },
    });
    expect((await evaluate(def, editEvent)).kind).toBe("deny");
  });

  test("skips when event has no tool", async () => {
    const def = rule("r").tool("Bash").then(({ deny }) => deny("no bash"));
    const promptEvent = makeEvent({ kind: "UserPromptSubmit", tool: undefined });
    const decision = await evaluate(def, promptEvent);
    expect(decision.kind).toBe("noop");
  });
});

// ---------------------------------------------------------------------------
// .mode() filter
// ---------------------------------------------------------------------------

describe("rule builder — .mode() filter", () => {
  test("passes when session mode matches .mode()", async () => {
    const def = rule("r").mode("testing").then(({ deny }) => deny("no edits in testing"));
    const session = makeSession({ activeMode: "testing" });
    const decision = await evaluate(def, makeEvent(), session);
    expect(decision.kind).toBe("deny");
  });

  test("skips when session mode does not match", async () => {
    const def = rule("r").mode("testing").then(({ deny }) => deny("blocked"));
    const session = makeSession({ activeMode: "implementation" });
    const decision = await evaluate(def, makeEvent(), session);
    expect(decision.kind).toBe("noop");
  });

  test("skips when session has no active mode", async () => {
    const def = rule("r").mode("testing").then(({ deny }) => deny("blocked"));
    const session = makeSession({ activeMode: undefined });
    const decision = await evaluate(def, makeEvent(), session);
    expect(decision.kind).toBe("noop");
  });

  test(".mode() accepts multiple modes", async () => {
    const def = rule("r").mode("review", "verification").then(({ deny }) => deny("read-only"));

    const reviewSession = makeSession({ activeMode: "review" });
    expect((await evaluate(def, makeEvent(), reviewSession)).kind).toBe("deny");

    const implSession = makeSession({ activeMode: "implementation" });
    expect((await evaluate(def, makeEvent(), implSession)).kind).toBe("noop");
  });
});

// ---------------------------------------------------------------------------
// .paths() filter
// ---------------------------------------------------------------------------

describe("rule builder — .paths() filter", () => {
  function editEvent(filePath: string): NormalizedEvent {
    return makeEvent({
      tool: { name: "Edit", input: { file_path: filePath, old_string: "x", new_string: "y" }, response: undefined, phase: "pre" },
    });
  }

  test("passes when file_path matches a pattern", async () => {
    const def = rule("r").paths("tests/**").then(({ ask }) => ask("confirm test edit"));
    expect((await evaluate(def, editEvent("tests/auth.test.ts"))).kind).toBe("ask");
  });

  test("skips when file_path does not match any pattern", async () => {
    const def = rule("r").paths("tests/**").then(({ ask }) => ask("confirm test edit"));
    expect((await evaluate(def, editEvent("src/auth.ts"))).kind).toBe("noop");
  });

  test("matches multiple patterns", async () => {
    const def = rule("r")
      .paths("tests/**", "**/*.test.*", "**/*.spec.*")
      .then(({ ask }) => ask("confirm test edit"));

    expect((await evaluate(def, editEvent("tests/auth.test.ts"))).kind).toBe("ask");
    expect((await evaluate(def, editEvent("src/auth.spec.ts"))).kind).toBe("ask");
    expect((await evaluate(def, editEvent("src/auth.ts"))).kind).toBe("noop");
  });

  test("skips when event has no tool input with file_path", async () => {
    const def = rule("r").paths("tests/**").then(({ ask }) => ask("confirm"));
    const bashEvent = makeEvent();
    expect((await evaluate(def, bashEvent)).kind).toBe("noop");
  });
});

// ---------------------------------------------------------------------------
// .excludePaths() filter
// ---------------------------------------------------------------------------

describe("rule builder — .excludePaths() filter", () => {
  function editEvent(filePath: string): NormalizedEvent {
    return makeEvent({
      tool: { name: "Edit", input: { file_path: filePath, old_string: "x", new_string: "y" }, response: undefined, phase: "pre" },
    });
  }

  test("skips when file_path matches an exclude pattern", async () => {
    const def = rule("r")
      .paths("src/**")
      .excludePaths("src/generated/**")
      .then(({ deny }) => deny("no edits"));

    expect((await evaluate(def, editEvent("src/auth.ts"))).kind).toBe("deny");
    expect((await evaluate(def, editEvent("src/generated/types.ts"))).kind).toBe("noop");
  });

  test("passes when file_path does not match exclude pattern", async () => {
    const def = rule("r")
      .excludePaths("src/generated/**")
      .then(({ deny }) => deny("blocked"));

    expect((await evaluate(def, editEvent("src/auth.ts"))).kind).toBe("deny");
  });
});

// ---------------------------------------------------------------------------
// .when() predicate
// ---------------------------------------------------------------------------

describe("rule builder — .when() predicate", () => {
  test("passes when predicate returns true", async () => {
    const def = rule("r")
      .on("PreToolUse")
      .when(({ event }) => /rm\s+-rf/.test(String(event.tool?.input.command ?? "")))
      .then(({ deny }) => deny("dangerous command"));

    const dangerEvent = makeEvent({
      tool: { name: "Bash", input: { command: "rm -rf /" }, response: undefined, phase: "pre" },
    });
    expect((await evaluate(def, dangerEvent)).kind).toBe("deny");
  });

  test("skips when predicate returns false", async () => {
    const def = rule("r")
      .when(({ event }) => /rm\s+-rf/.test(String(event.tool?.input.command ?? "")))
      .then(({ deny }) => deny("dangerous command"));

    expect((await evaluate(def, makeEvent())).kind).toBe("noop");
  });

  test("supports async predicates", async () => {
    const def = rule("r")
      .when(async () => {
        await new Promise<void>((resolve) => setTimeout(resolve, 5));
        return true;
      })
      .then(({ allow }) => allow());

    expect((await evaluate(def)).kind).toBe("allow");
  });

  test("all predicates must pass", async () => {
    const def = rule("r")
      .when(() => true)
      .when(() => false)
      .then(({ deny }) => deny("blocked"));

    expect((await evaluate(def)).kind).toBe("noop");
  });
});

// ---------------------------------------------------------------------------
// Combined filters
// ---------------------------------------------------------------------------

describe("rule builder — combined filters", () => {
  test("spec example: testing mode + test file paths requires approval", async () => {
    const testingRule = rule("testing-ask-before-test-edit")
      .mode("testing")
      .on("PreToolUse")
      .tools("Edit", "Write", "MultiEdit")
      .paths("tests/**", "__tests__/**", "**/*.test.*", "**/*.spec.*")
      .then(({ ask }) =>
        ask("Testing mode treats tests as the behavior contract. Confirm this edit.")
      );

    const def = testingRule;
    const testingSession = makeSession({ activeMode: "testing" });

    const testFileEdit = makeEvent({
      kind: "PreToolUse",
      tool: { name: "Edit", input: { file_path: "tests/auth.test.ts", old_string: "x", new_string: "y" }, response: undefined, phase: "pre" },
    });
    expect((await evaluate(def, testFileEdit, testingSession)).kind).toBe("ask");

    // Wrong mode — should be noop
    const implSession = makeSession({ activeMode: "implementation" });
    expect((await evaluate(def, testFileEdit, implSession)).kind).toBe("noop");

    // Right mode, wrong tool — should be noop
    const bashEvent = makeEvent({ kind: "PreToolUse" }); // Bash tool, not Edit/Write/MultiEdit
    expect((await evaluate(def, bashEvent, testingSession)).kind).toBe("noop");

    // Right mode, right tool, wrong path — should be noop
    const srcEdit = makeEvent({
      kind: "PreToolUse",
      tool: { name: "Edit", input: { file_path: "src/auth.ts", old_string: "x", new_string: "y" }, response: undefined, phase: "pre" },
    });
    expect((await evaluate(def, srcEdit, testingSession)).kind).toBe("noop");
  });
});

// ---------------------------------------------------------------------------
// Async handler
// ---------------------------------------------------------------------------

describe("rule builder — async handlers", () => {
  test("supports async handler", async () => {
    const def = rule("r").then(async ({ deny }) => {
      await new Promise<void>((resolve) => setTimeout(resolve, 5));
      return deny("async denial");
    });

    const decision = await evaluate(def);
    expect(decision).toEqual({ kind: "deny", reason: "async denial" });
  });

  test("async handler can access facts", async () => {
    const def = rule("r").then(async ({ facts, allow, context }) => {
      const hint = await facts.get("nearestTest");
      return allow(context(`Nearest test: ${String(hint ?? "none")}`));
    });

    const engine = new Engine({
      rules: [def],
      factProviders: [
        { name: "nearestTest", scope: "event", provider: () => "tests/auth.test.ts" },
      ],
    });

    const decision = await engine.process(makeEvent(), makeSession());
    expect(decision).toMatchObject({
      kind: "allow",
      additionalContext: ["Nearest test: tests/auth.test.ts"],
    });
  });
});

// ---------------------------------------------------------------------------
// Adapter integration — allow with additionalContext
// ---------------------------------------------------------------------------

describe("adapter — AllowDecision with additionalContext", () => {
  test("allow() with context emits additionalContext in hookSpecificOutput", async () => {
    const { runAdapter } = await import("./adapter.js");

    const preToolInput = {
      hook_event_name: "PreToolUse",
      session_id: "sess-context-test",
      tool_name: "Edit",
      tool_input: { file_path: "src/auth.ts", old_string: "x", new_string: "y" },
    };

    const captured = { stdout: "", exitCode: -1 };

    class ExitError extends Error {
      constructor(public readonly code: number) { super(`exit(${code})`); }
    }

    const def = rule("inject-context")
      .then(({ allow, context }) =>
        allow(context("You are in implementation mode.", "Follow TDD."))
      );

    try {
      await runAdapter([def], {
        readInput: async () => JSON.stringify(preToolInput),
        writeOutput: (t) => { captured.stdout += t; },
        writeError: () => {},
        exit: (code) => { captured.exitCode = code; throw new ExitError(code); },
        useMemoryStore: true,
      });
    } catch (err) {
      if (!(err instanceof ExitError)) throw err;
    }

    expect(captured.exitCode).toBe(0);
    const parsed = JSON.parse(captured.stdout) as Record<string, Record<string, string>>;
    expect(parsed["hookSpecificOutput"]?.["permissionDecision"]).toBe("allow");
    expect(parsed["hookSpecificOutput"]?.["additionalContext"]).toBe(
      "You are in implementation mode.\n\nFollow TDD."
    );
  });
});
