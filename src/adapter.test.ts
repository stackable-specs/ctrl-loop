import { describe, expect, test } from "bun:test";
import { runAdapter } from "./adapter.js";
import type { AdapterOptions, Decision, RuleDefinition } from "./index.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

interface CapturedOutput {
  stdout: string;
  stderr: string;
  exitCode: number;
}

function makeOptions(
  inputJson: unknown,
  ruleOverrides: RuleDefinition[] = [],
): { options: AdapterOptions; rules: RuleDefinition[]; captured: CapturedOutput } {
  const captured: CapturedOutput = { stdout: "", stderr: "", exitCode: -1 };

  const options: AdapterOptions = {
    readInput: async () => JSON.stringify(inputJson),
    writeOutput: (text) => {
      captured.stdout += text;
    },
    writeError: (text) => {
      captured.stderr += text;
    },
    exit: (code) => {
      captured.exitCode = code;
      // Simulate exit without actually exiting; throw to break execution flow
      throw new ExitError(code);
    },
    useMemoryStore: true,
  };

  return { options, rules: ruleOverrides, captured };
}

class ExitError extends Error {
  constructor(public readonly code: number) {
    super(`exit(${code})`);
  }
}

async function run(input: unknown, rules: RuleDefinition[] = []): Promise<CapturedOutput> {
  const { options, captured } = makeOptions(input, rules);
  try {
    await runAdapter(rules, options);
  } catch (err) {
    if (!(err instanceof ExitError)) {
      throw err;
    }
  }
  return captured;
}

const preToolUseInput = {
  hook_event_name: "PreToolUse",
  session_id: "sess-adapter-test",
  tool_name: "Bash",
  tool_input: { command: "ls" },
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("runAdapter", () => {
  test("emits allow hookSpecificOutput for allow decision", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "allow-all",
        handler: (): Decision => ({ kind: "allow" }),
      },
    ];

    const result = await run(preToolUseInput, rules);

    expect(result.exitCode).toBe(0);
    const parsed: unknown = JSON.parse(result.stdout);
    expect(parsed).toMatchObject({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "allow",
      },
    });
  });

  test("emits deny hookSpecificOutput with reason for deny decision", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "deny-all",
        handler: (): Decision => ({ kind: "deny", reason: "not allowed" }),
      },
    ];

    const result = await run(preToolUseInput, rules);

    expect(result.exitCode).toBe(0);
    const parsed: unknown = JSON.parse(result.stdout);
    expect(parsed).toMatchObject({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: "not allowed",
      },
    });
  });

  test("emits ask hookSpecificOutput with reason for ask decision", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "ask-user",
        handler: (): Decision => ({ kind: "ask", reason: "please confirm" }),
      },
    ];

    const result = await run(preToolUseInput, rules);

    expect(result.exitCode).toBe(0);
    const parsed: unknown = JSON.parse(result.stdout);
    expect(parsed).toMatchObject({
      hookSpecificOutput: {
        permissionDecision: "ask",
        permissionDecisionReason: "please confirm",
      },
    });
  });

  test("emits defer hookSpecificOutput for defer decision", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "defer-all",
        handler: (): Decision => ({ kind: "defer", reason: "needs external approval" }),
      },
    ];

    const result = await run(preToolUseInput, rules);

    expect(result.exitCode).toBe(0);
    const parsed: unknown = JSON.parse(result.stdout);
    expect(parsed).toMatchObject({
      hookSpecificOutput: {
        permissionDecision: "defer",
        permissionDecisionReason: "needs external approval",
      },
    });
  });

  test("produces empty stdout and exits 0 for noop decision", async () => {
    const result = await run(preToolUseInput, []);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toBe("");
  });

  test("exits with policyBlock code for block decision on Stop event", async () => {
    const stopInput = {
      hook_event_name: "Stop",
      session_id: "sess-adapter-test",
      last_assistant_message: "Done.",
    };

    const rules: RuleDefinition[] = [
      {
        id: "block-stop",
        events: ["Stop"],
        handler: (): Decision => ({ kind: "block", reason: "tests must pass first" }),
      },
    ];

    const result = await run(stopInput, rules);

    expect(result.exitCode).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("tests must pass first");
  });

  test("exits with runtimeError code on empty stdin", async () => {
    const { options, captured } = makeOptions("");
    try {
      await runAdapter([], {
        ...options,
        readInput: async () => "",
      });
    } catch (err) {
      if (!(err instanceof ExitError)) throw err;
    }
    expect(captured.exitCode).toBe(1);
    expect(captured.stderr).toContain("empty stdin");
  });

  test("exits with runtimeError code on invalid JSON", async () => {
    const { options, captured } = makeOptions("");
    try {
      await runAdapter([], {
        ...options,
        readInput: async () => "not json at all",
      });
    } catch (err) {
      if (!(err instanceof ExitError)) throw err;
    }
    expect(captured.exitCode).toBe(1);
    expect(captured.stderr).toContain("invalid JSON");
  });

  test("emits updatedInput for modifyInput decision", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "modify-input",
        handler: (): Decision => ({
          kind: "modifyInput",
          updatedInput: { command: "ls -la", timeout: 30 },
        }),
      },
    ];

    const result = await run(preToolUseInput, rules);

    expect(result.exitCode).toBe(0);
    const parsed: unknown = JSON.parse(result.stdout);
    expect(parsed).toMatchObject({
      hookSpecificOutput: {
        permissionDecision: "allow",
        updatedInput: { command: "ls -la", timeout: 30 },
      },
    });
  });

  test("emits both updatedInput and additionalContext when modifyInput decision includes contextLines", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "modify-with-context",
        handler: (): Decision => ({
          kind: "modifyInput",
          updatedInput: { command: "ls -la", timeout: 30 },
          contextLines: ["Timeout added for safety.", "Verbose output enabled."],
        }),
      },
    ];

    const result = await run(preToolUseInput, rules);

    expect(result.exitCode).toBe(0);
    const parsed: unknown = JSON.parse(result.stdout);
    expect(parsed).toMatchObject({
      hookSpecificOutput: {
        permissionDecision: "allow",
        updatedInput: { command: "ls -la", timeout: 30 },
        additionalContext: "Timeout added for safety.\n\nVerbose output enabled.",
      },
    });
  });

  test("emits additionalContext joined with double newline for context decision", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "inject-context",
        handler: (): Decision => ({
          kind: "context",
          contextLines: ["Line one.", "Line two."],
        }),
      },
    ];

    const result = await run(preToolUseInput, rules);

    expect(result.exitCode).toBe(0);
    const parsed: unknown = JSON.parse(result.stdout);
    expect(parsed).toMatchObject({
      hookSpecificOutput: {
        permissionDecision: "allow",
        additionalContext: "Line one.\n\nLine two.",
      },
    });
  });

  test("supports configurable exit codes", async () => {
    const rules: RuleDefinition[] = [
      {
        id: "block-stop",
        events: ["Stop"],
        handler: (): Decision => ({ kind: "block", reason: "halt" }),
      },
    ];

    const stopInput = {
      hook_event_name: "Stop",
      session_id: "sess-adapter-test",
    };

    const captured: CapturedOutput = { stdout: "", stderr: "", exitCode: -1 };
    const options: AdapterOptions = {
      readInput: async () => JSON.stringify(stopInput),
      writeOutput: (text) => {
        captured.stdout += text;
      },
      writeError: (text) => {
        captured.stderr += text;
      },
      exit: (code) => {
        captured.exitCode = code;
        throw new ExitError(code);
      },
      useMemoryStore: true,
      exitCodes: { success: 0, policyBlock: 99, runtimeError: 1 },
    };

    try {
      await runAdapter(rules, options);
    } catch (err) {
      if (!(err instanceof ExitError)) throw err;
    }

    expect(captured.exitCode).toBe(99);
  });

  test("handles unknown event kinds without crashing (produces noop)", async () => {
    const unknownInput = {
      hook_event_name: "FutureUnknownEvent",
      session_id: "sess-adapter-test",
    };

    const result = await run(unknownInput, []);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toBe("");
  });

  test("exits with runtimeError code when readInput throws", async () => {
    const captured: CapturedOutput = { stdout: "", stderr: "", exitCode: -1 };
    const options: AdapterOptions = {
      readInput: async () => {
        throw new Error("stdin pipe broken");
      },
      writeOutput: (text) => {
        captured.stdout += text;
      },
      writeError: (text) => {
        captured.stderr += text;
      },
      exit: (code) => {
        captured.exitCode = code;
        throw new ExitError(code);
      },
      useMemoryStore: true,
    };
    try {
      await runAdapter([], options);
    } catch (err) {
      if (!(err instanceof ExitError)) throw err;
    }
    expect(captured.exitCode).toBe(1);
    expect(captured.stderr).toContain("failed to read stdin");
  });

  test("exits with runtimeError when JSON is a non-object (array)", async () => {
    const captured: CapturedOutput = { stdout: "", stderr: "", exitCode: -1 };
    const options: AdapterOptions = {
      readInput: async () => "[1, 2, 3]",
      writeOutput: (text) => {
        captured.stdout += text;
      },
      writeError: (text) => {
        captured.stderr += text;
      },
      exit: (code) => {
        captured.exitCode = code;
        throw new ExitError(code);
      },
      useMemoryStore: true,
    };
    try {
      await runAdapter([], options);
    } catch (err) {
      if (!(err instanceof ExitError)) throw err;
    }
    expect(captured.exitCode).toBe(1);
    expect(captured.stderr).toContain("invalid JSON");
  });

  test("uses file store when useMemoryStore is false (with temp stateDir)", async () => {
    const { mkdtempSync, rmSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");

    const tmpDir = mkdtempSync(join(tmpdir(), "ctrl-loop-adapter-test-"));
    try {
      const rules: RuleDefinition[] = [
        {
          id: "allow-all",
          handler: (): Decision => ({ kind: "allow" }),
        },
      ];

      const captured: CapturedOutput = { stdout: "", stderr: "", exitCode: -1 };
      const options: AdapterOptions = {
        readInput: async () => JSON.stringify(preToolUseInput),
        writeOutput: (text) => {
          captured.stdout += text;
        },
        writeError: (text) => {
          captured.stderr += text;
        },
        exit: (code) => {
          captured.exitCode = code;
          throw new ExitError(code);
        },
        useMemoryStore: false,
        stateDir: tmpDir,
      };

      try {
        await runAdapter(rules, options);
      } catch (err) {
        if (!(err instanceof ExitError)) throw err;
      }

      expect(captured.exitCode).toBe(0);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
