import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Engine } from "../../src/engine.js";
import { normalizeEvent } from "../../src/normalizer.js";
import { createEmptySession } from "../../src/session.js";
import type { Decision, RuleDefinition } from "../../src/types.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function loadFixture(filename: string): Readonly<Record<string, unknown>> {
  const fixturePath = join(import.meta.dir, "../fixtures", filename);
  const raw: unknown = JSON.parse(readFileSync(fixturePath, "utf8"));
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new TypeError(`Fixture "${filename}" is not a JSON object`);
  }
  return raw as Readonly<Record<string, unknown>>;
}

// ---------------------------------------------------------------------------
// Integration tests: no mocking of engine internals
// ---------------------------------------------------------------------------

describe("Engine integration: pre-tool-use fixture", () => {
  test("deny rule fires on fixture PreToolUse event", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "deny-dangerous-rm",
        events: ["PreToolUse"],
        handler: (event): Decision | undefined => {
          const command = event.tool?.input.command;
          if (typeof command === "string" && command.includes("rm -rf")) {
            return { kind: "deny", reason: "dangerous rm command detected" };
          }
          return undefined;
        },
      },
    ];

    const engine = new Engine({ rules });
    const rawPayload = loadFixture("pre-tool-use.json");
    const event = normalizeEvent(rawPayload);
    const session = createEmptySession(event.sessionId);

    const decision = await engine.process(event, session);

    expect(decision.kind).toBe("deny");
    if (decision.kind === "deny") {
      expect(decision.reason).toContain("dangerous rm");
    }
  });

  test("noop when no rule matches fixture event", async () => {
    const engine = new Engine({ rules: [] });
    const rawPayload = loadFixture("pre-tool-use.json");
    const event = normalizeEvent(rawPayload);
    const session = createEmptySession(event.sessionId);

    const decision = await engine.process(event, session);

    expect(decision.kind).toBe("noop");
  });

  test("allow rule fires when pattern does not match fixture", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "deny-curl-pipe",
        events: ["PreToolUse"],
        handler: (event): Decision | undefined => {
          const command = event.tool?.input.command;
          if (typeof command === "string" && /curl.*\|.*sh/i.test(command)) {
            return { kind: "deny", reason: "pipe-to-shell detected" };
          }
          return { kind: "allow" };
        },
      },
    ];

    const engine = new Engine({ rules });
    const rawPayload = loadFixture("pre-tool-use.json");
    const event = normalizeEvent(rawPayload);
    const session = createEmptySession(event.sessionId);

    // The fixture command is "rm -rf /tmp/test-dir", not a curl pipe
    const decision = await engine.process(event, session);
    expect(decision.kind).toBe("allow");
  });
});

describe("Engine integration: stop fixture", () => {
  test("block rule fires on Stop event when condition matches", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "enforce-test-on-stop",
        events: ["Stop"],
        handler: (_event, session): Decision | undefined => {
          if (session.codeEdited && !session.testsRan) {
            return {
              kind: "block",
              reason: "code was edited but tests were not run",
            };
          }
          return undefined;
        },
      },
    ];

    const engine = new Engine({ rules });
    const rawPayload = loadFixture("stop.json");
    const event = normalizeEvent(rawPayload);

    // Simulate a session where code was edited but tests were not run
    const session = createEmptySession(event.sessionId);
    session.codeEdited = true;
    session.testsRan = false;

    const decision = await engine.process(event, session);

    expect(decision.kind).toBe("block");
    if (decision.kind === "block") {
      expect(decision.reason).toContain("tests were not run");
    }
  });

  test("noop on Stop when no code was edited", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "enforce-test-on-stop",
        events: ["Stop"],
        handler: (_event, session): Decision | undefined => {
          if (session.codeEdited && !session.testsRan) {
            return { kind: "block", reason: "tests required" };
          }
          return undefined;
        },
      },
    ];

    const engine = new Engine({ rules });
    const rawPayload = loadFixture("stop.json");
    const event = normalizeEvent(rawPayload);

    // Fresh session: no edits
    const session = createEmptySession(event.sessionId);

    const decision = await engine.process(event, session);

    expect(decision.kind).toBe("noop");
  });

  test("lastAssistantMessage is available in Stop event", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "check-final-message",
        events: ["Stop"],
        handler: (event): Decision | undefined => {
          const msg = event.lastAssistantMessage ?? "";
          if (msg.toLowerCase().includes("tests pass")) {
            return { kind: "allow" };
          }
          return { kind: "block", reason: "final message must mention test status" };
        },
      },
    ];

    const engine = new Engine({ rules });
    const rawPayload = loadFixture("stop.json");
    const event = normalizeEvent(rawPayload);
    const session = createEmptySession(event.sessionId);

    // Fixture has "All tests pass." in the message
    const decision = await engine.process(event, session);
    expect(decision.kind).toBe("allow");
  });

  test("raw payload is preserved verbatim in fixture events", async () => {
    const rawPayload = loadFixture("stop.json");
    const event = normalizeEvent(rawPayload);
    expect(event.raw).toBe(rawPayload);
    expect(event.raw.hook_event_name).toBe("Stop");
  });
});

describe("Engine integration: session state across multiple events", () => {
  test("session state is shared across sequential process calls", async () => {
    const editRule: RuleDefinition = {
      id: "track-edits",
      events: ["PostToolUse"],
      handler: (event, session): Decision | undefined => {
        const toolName = event.tool?.name;
        if (toolName === "Write" || toolName === "Edit") {
          session.codeEdited = true;
          const filePath = event.tool?.input.file_path;
          if (typeof filePath === "string") {
            session.editedFiles.push(filePath);
          }
        }
        return undefined;
      },
    };

    const stopRule: RuleDefinition = {
      id: "enforce-tests",
      events: ["Stop"],
      handler: (_event, session): Decision | undefined => {
        if (session.codeEdited && !session.testsRan) {
          return { kind: "block", reason: "run tests before stopping" };
        }
        return undefined;
      },
    };

    const engine = new Engine({ rules: [editRule, stopRule] });
    const session = createEmptySession("sess-multi");

    // Simulate a Write event
    const writeEvent = normalizeEvent({
      hook_event_name: "PostToolUse",
      session_id: "sess-multi",
      tool_name: "Write",
      tool_input: { file_path: "/src/foo.ts", content: "export const x = 1;" },
    });
    await engine.process(writeEvent, session);

    expect(session.codeEdited).toBe(true);
    expect(session.editedFiles).toContain("/src/foo.ts");

    // Now process a Stop event — should block because tests didn't run
    const stopEvent = normalizeEvent({
      hook_event_name: "Stop",
      session_id: "sess-multi",
      last_assistant_message: "Done.",
    });
    const decision = await engine.process(stopEvent, session);
    expect(decision.kind).toBe("block");
  });
});
