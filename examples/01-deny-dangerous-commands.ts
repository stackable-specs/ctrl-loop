/**
 * Example 1: Deny dangerous Bash commands
 *
 * The simplest use case: intercept PreToolUse events and block commands that
 * match a blocklist before Claude Code executes them.
 *
 * Run:
 *   echo '<pre-tool-use-json>' | bun run examples/01-deny-dangerous-commands.ts
 */

import { rule, runAdapter } from "../src/index.js";

const BLOCKLIST = [
  /rm\s+-rf/,
  /sudo\s+rm/,
  /mkfs/,
  /dd\s+if=\/dev\/zero/,
  /:\(\)\{:\|:&\};:/,
];

const denyDangerousCommands = rule("deny-dangerous-commands")
  .description("Block shell commands that could cause irreversible damage")
  .on("PreToolUse")
  .tool("Bash")
  .then(({ event, deny }) => {
    const command = event.tool?.input.command;
    if (typeof command !== "string") return undefined;

    const matched = BLOCKLIST.find((pattern) => pattern.test(command));
    if (matched) {
      return deny(
        `Blocked by policy: command matches dangerous pattern (${matched.source})`,
      );
    }

    return undefined;
  });

await runAdapter([denyDangerousCommands], { stateDir: ".ctrl-loop/sessions" });
