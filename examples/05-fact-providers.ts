/**
 * Example 5: Fact providers for shared, cached context
 *
 * Fact providers compute values once per event (or once per session) and
 * make them available to all rules via `facts.get(name)`. This avoids
 * repeating expensive lookups — e.g. reading a file, calling an API, or
 * parsing the git log — across rules that all need the same data.
 *
 * This example implements:
 *   - A "gitStatus" fact that reads uncommitted changes once per event
 *   - An "isProtectedBranch" fact cached for the whole session
 *   - Rules that use those facts to gate tool execution
 *
 * Because runAdapter does not expose factProviders, this example uses the
 * Engine directly and wires its own stdin/stdout/session plumbing.
 *
 * Run:
 *   echo '<pre-tool-use-json>' | bun run examples/05-fact-providers.ts
 */

import { execSync } from "node:child_process";
import { Engine, createFileStore, normalizeEvent, rule } from "../src/index.js";
import type { AdapterOutput, FactProviderRegistration } from "../src/index.js";

// ---------------------------------------------------------------------------
// Fact providers
// ---------------------------------------------------------------------------

const PROTECTED_BRANCHES = new Set(["main", "master", "production", "release"]);

const gitStatusProvider: FactProviderRegistration = {
  name: "gitStatus",
  scope: "event", // re-evaluated on every hook event
  provider: () => {
    try {
      const output = execSync("git status --porcelain", { encoding: "utf8" });
      return {
        hasUncommittedChanges: output.trim().length > 0,
        changedFiles: output
          .trim()
          .split("\n")
          .filter(Boolean)
          .map((line) => line.slice(3)),
      };
    } catch {
      return { hasUncommittedChanges: false, changedFiles: [] };
    }
  },
};

const currentBranchProvider: FactProviderRegistration = {
  name: "isProtectedBranch",
  scope: "session", // computed once; the branch won't change mid-session
  provider: () => {
    try {
      const branch = execSync("git rev-parse --abbrev-ref HEAD", {
        encoding: "utf8",
      }).trim();
      return PROTECTED_BRANCHES.has(branch);
    } catch {
      return false;
    }
  },
};

// ---------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------

const blockForcePushOnProtected = rule("block-force-push-protected")
  .description("Deny git push --force on protected branches")
  .on("PreToolUse")
  .tool("Bash")
  .when(({ event }) =>
    /git\s+push.*--force/.test(String(event.tool?.input.command ?? "")),
  )
  .then(async ({ facts, deny }) => {
    const isProtected = await facts.get("isProtectedBranch");
    if (isProtected) {
      return deny("Force-pushing to a protected branch is not allowed.");
    }
    return undefined;
  });

const warnAboutUncommittedChanges = rule("warn-uncommitted-changes")
  .description(
    "Inject a reminder when the working tree is dirty before test runs",
  )
  .on("PreToolUse")
  .tool("Bash")
  .when(({ event }) =>
    /\bbun\s+test\b|\bjest\b|\bvitest\b/.test(
      String(event.tool?.input.command ?? ""),
    ),
  )
  .then(async ({ facts, context }) => {
    const status = (await facts.get("gitStatus")) as {
      hasUncommittedChanges: boolean;
      changedFiles: string[];
    };

    if (status.hasUncommittedChanges) {
      return context(
        `Warning: ${status.changedFiles.length} file(s) have uncommitted changes.`,
        "Commit or stash before running tests to keep results reproducible.",
      );
    }

    return undefined;
  });

// ---------------------------------------------------------------------------
// Manual adapter wiring (Engine.process → stdout JSON)
// ---------------------------------------------------------------------------

const engine = new Engine({
  rules: [blockForcePushOnProtected, warnAboutUncommittedChanges],
  factProviders: [gitStatusProvider, currentBranchProvider],
});

const store = createFileStore(".ctrl-loop/sessions");

const rawInput = await new Promise<string>((resolve) => {
  let buf = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk: string) => {
    buf += chunk;
  });
  process.stdin.on("end", () => resolve(buf));
});

const rawPayload = JSON.parse(rawInput) as Record<string, unknown>;
const event = normalizeEvent(rawPayload);
const session = store.load(event.sessionId);

const decision = await engine.process(event, session);
store.save(session);

const hookEventName =
  typeof rawPayload.hook_event_name === "string"
    ? rawPayload.hook_event_name
    : event.kind;

switch (decision.kind) {
  case "block":
    process.stderr.write(`ctrl-loop: policy block: ${decision.reason}\n`);
    process.exit(2);
    break;

  case "noop":
    process.exit(0);
    break;

  case "deny":
  case "ask":
  case "defer": {
    const output: AdapterOutput = {
      hookSpecificOutput: {
        hookEventName,
        permissionDecision: decision.kind,
        permissionDecisionReason: decision.reason,
      },
    };
    process.stdout.write(JSON.stringify(output));
    process.exit(0);
    break;
  }

  case "context": {
    const output: AdapterOutput = {
      hookSpecificOutput: {
        hookEventName,
        permissionDecision: "allow",
        additionalContext: decision.contextLines.join("\n\n"),
      },
    };
    process.stdout.write(JSON.stringify(output));
    process.exit(0);
    break;
  }

  default:
    process.exit(0);
}
