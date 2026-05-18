#!/usr/bin/env node
import { Engine } from "./engine.js";
import { normalizeEvent } from "./normalizer.js";
import { createFileStore, createMemoryStore } from "./session.js";
import type {
  AdapterOutput,
  AllowDecision,
  AskDecision,
  ContextDecision,
  Decision,
  DeferDecision,
  DenyDecision,
  ExitCodes,
  HookSpecificOutput,
  ModifyInputDecision,
  NormalizedEvent,
  RuleDefinition,
} from "./types.js";
import { DEFAULT_EXIT_CODES } from "./types.js";

// ---------------------------------------------------------------------------
// Adapter options (injectable for testing)
// ---------------------------------------------------------------------------

export interface AdapterOptions {
  readonly readInput?: () => Promise<string>;
  readonly writeOutput?: (text: string) => void;
  readonly writeError?: (text: string) => void;
  readonly exit?: (code: number) => never;
  readonly stateDir?: string;
  readonly exitCodes?: ExitCodes;
  readonly useMemoryStore?: boolean;
}

// ---------------------------------------------------------------------------
// Decision types that produce structured hookSpecificOutput
// ---------------------------------------------------------------------------

type StructuredDecision =
  | AllowDecision
  | DenyDecision
  | AskDecision
  | DeferDecision
  | ModifyInputDecision
  | ContextDecision;

function buildHookSpecificOutput(
  decision: StructuredDecision,
  hookEventName: string,
): HookSpecificOutput {
  switch (decision.kind) {
    case "allow":
      return {
        hookEventName,
        permissionDecision: "allow",
        ...(decision.additionalContext !== undefined &&
        decision.additionalContext.length > 0
          ? { additionalContext: decision.additionalContext.join("\n\n") }
          : {}),
      };

    case "deny":
      return {
        hookEventName,
        permissionDecision: "deny",
        permissionDecisionReason: decision.reason,
      };

    case "ask":
      return {
        hookEventName,
        permissionDecision: "ask",
        permissionDecisionReason: decision.reason,
      };

    case "defer":
      return {
        hookEventName,
        permissionDecision: "defer",
        permissionDecisionReason: decision.reason,
      };

    case "modifyInput":
      return {
        hookEventName,
        permissionDecision: "allow",
        updatedInput: decision.updatedInput,
        ...(decision.contextLines !== undefined &&
        decision.contextLines.length > 0
          ? { additionalContext: decision.contextLines.join("\n\n") }
          : {}),
      };

    case "context":
      return {
        hookEventName,
        permissionDecision: "allow",
        additionalContext: decision.contextLines.join("\n\n"),
      };

    default: {
      const _exhaustive: never = decision;
      return _exhaustive;
    }
  }
}

function resolveHookEventName(event: NormalizedEvent): string {
  const raw = event.raw.hook_event_name;
  return typeof raw === "string" ? raw : event.kind;
}

/**
 * Default stdin reader: reads all bytes from process.stdin and returns as a string.
 * Exported for testing the production stdin path.
 */
export async function readStdin(): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let buffer = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk: string) => {
      buffer += chunk;
    });
    process.stdin.on("end", () => resolve(buffer));
    process.stdin.on("error", reject);
  });
}

// ---------------------------------------------------------------------------
// Internal runner (returns exit code rather than calling exit directly)
// ---------------------------------------------------------------------------

interface RunResult {
  readonly exitCode: number;
  readonly stdout: string | undefined;
  readonly stderr: string | undefined;
}

async function computeResult(
  rules: ReadonlyArray<RuleDefinition>,
  options: AdapterOptions,
  exitCodes: ExitCodes,
): Promise<RunResult> {
  const readInput = options.readInput ?? readStdin;

  const stateDir = options.stateDir ?? ".ctrl-loop/sessions";

  const sessionStore =
    options.useMemoryStore === true
      ? createMemoryStore()
      : createFileStore(stateDir);

  const engine = new Engine({ rules });

  let rawInput: string;
  try {
    rawInput = await readInput();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      exitCode: exitCodes.runtimeError,
      stdout: undefined,
      stderr: `ctrl-loop-adapter: failed to read stdin: ${message}\n`,
    };
  }

  if (rawInput.trim() === "") {
    return {
      exitCode: exitCodes.runtimeError,
      stdout: undefined,
      stderr: "ctrl-loop-adapter: empty stdin\n",
    };
  }

  let rawPayload: Readonly<Record<string, unknown>>;
  try {
    const parsed: unknown = JSON.parse(rawInput);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      throw new TypeError("Expected a JSON object");
    }
    rawPayload = parsed as Readonly<Record<string, unknown>>;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      exitCode: exitCodes.runtimeError,
      stdout: undefined,
      stderr: `ctrl-loop-adapter: invalid JSON input: ${message}\n`,
    };
  }

  const event = normalizeEvent(rawPayload);
  const session = sessionStore.load(event.sessionId);

  let decision: Decision;
  try {
    decision = await engine.process(event, session);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      exitCode: exitCodes.runtimeError,
      stdout: undefined,
      stderr: `ctrl-loop-adapter: engine error: ${message}\n`,
    };
  }

  // Persist updated session state (non-fatal)
  try {
    sessionStore.save(session);
  } catch {
    // proceed even if persistence fails
  }

  const hookEventName = resolveHookEventName(event);

  switch (decision.kind) {
    case "block":
      return {
        exitCode: exitCodes.policyBlock,
        stdout: undefined,
        stderr: `ctrl-loop-adapter: policy block: ${decision.reason}\n`,
      };

    case "noop":
      return {
        exitCode: exitCodes.success,
        stdout: undefined,
        stderr: undefined,
      };

    default: {
      const hookSpecificOutput = buildHookSpecificOutput(
        decision,
        hookEventName,
      );
      const output: AdapterOutput = { hookSpecificOutput };
      return {
        exitCode: exitCodes.success,
        stdout: JSON.stringify(output),
        stderr: undefined,
      };
    }
  }
}

// ---------------------------------------------------------------------------
// Main adapter runner
// ---------------------------------------------------------------------------

export async function runAdapter(
  rules: ReadonlyArray<RuleDefinition>,
  options: AdapterOptions = {},
): Promise<void> {
  const exitCodes: ExitCodes = options.exitCodes ?? DEFAULT_EXIT_CODES;

  const writeOutput =
    options.writeOutput ?? ((text: string) => process.stdout.write(text));
  const writeError =
    options.writeError ?? ((text: string) => process.stderr.write(text));
  const exitProcess =
    options.exit ??
    ((code: number): never => {
      process.exit(code);
    });

  const result = await computeResult(rules, options, exitCodes);

  if (result.stderr !== undefined) {
    writeError(result.stderr);
  }
  if (result.stdout !== undefined) {
    writeOutput(result.stdout);
  }

  exitProcess(result.exitCode);
}
