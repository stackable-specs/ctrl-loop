/**
 * Example 3: SDLC mode gate
 *
 * Demonstrates the SdlcMode field in SessionState. A user-prompt rule sets
 * the active mode based on keywords in the prompt. Subsequent PreToolUse
 * rules enforce that only mode-appropriate tools may run.
 *
 * Modes and allowed tools in this example:
 *   planning     → no code tools (only search/read)
 *   design       → read-only (no write)
 *   implementation → all tools
 *   testing      → all tools
 *   review       → read-only
 *   release      → restricted to release-specific scripts
 *
 * Run:
 *   echo '<pre-tool-use-json>' | bun run examples/03-sdlc-mode-guard.ts
 */

import { rule, runAdapter } from "../src/index.js";
import type { SdlcMode } from "../src/index.js";

const WRITE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);
const EXEC_TOOLS = new Set(["Bash", "computer"]);

function detectModeFromPrompt(prompt: string): SdlcMode | undefined {
  const lower = prompt.toLowerCase();
  if (/\bplanning\b|\bplan\s+out\b|\bbrainstorm\b/.test(lower))
    return "planning";
  if (/\bdesign\b|\barchitect\b|\bdraft\b/.test(lower)) return "design";
  if (/\bimplement\b|\bbuild\b|\bcode\b/.test(lower)) return "implementation";
  if (/\btest\b|\btdd\b|\bspec\b/.test(lower)) return "testing";
  if (/\breview\b|\baudit\b/.test(lower)) return "review";
  if (/\brelease\b|\bdeploy\b|\bship\b/.test(lower)) return "release";
  return undefined;
}

const detectMode = rule("detect-mode-from-prompt")
  .description("Infer SDLC mode from the user's prompt if not already locked")
  .on("UserPromptSubmit")
  .then(({ event, session }) => {
    if (session.modeLocked) return undefined;

    const prompt =
      event.lastAssistantMessage ??
      (event.raw.prompt as string | undefined) ??
      "";
    const mode = detectModeFromPrompt(prompt);
    if (mode !== undefined) {
      session.activeMode = mode;
    }

    return undefined;
  });

const enforceModeGate = rule("enforce-mode-gate")
  .description("Restrict tool use to what the active SDLC mode permits")
  .on("PreToolUse")
  .then(({ event, session, deny, ask }) => {
    const mode = session.activeMode;
    const tool = event.tool?.name;
    if (mode === undefined || tool === undefined) return undefined;

    switch (mode) {
      case "planning":
        if (WRITE_TOOLS.has(tool) || EXEC_TOOLS.has(tool)) {
          return deny(
            `Tool "${tool}" is not allowed in planning mode. Switch to implementation mode to write code.`,
          );
        }
        break;

      case "design":
      case "review":
        if (WRITE_TOOLS.has(tool)) {
          return deny(
            `Tool "${tool}" is read-only in ${mode} mode. No file modifications permitted.`,
          );
        }
        break;

      case "release": {
        const command =
          typeof event.tool?.input.command === "string"
            ? event.tool.input.command
            : "";
        const isReleaseCommand =
          /\b(bun run release|npm run release|gh release)\b/.test(command);
        if (EXEC_TOOLS.has(tool) && !isReleaseCommand) {
          return ask(
            `Command "${command}" requires explicit approval in release mode.`,
          );
        }
        break;
      }

      default:
        break;
    }

    return undefined;
  });

const injectModeContext = rule("inject-mode-context")
  .description("Remind the agent which SDLC mode is active on every PreToolUse")
  .on("PreToolUse")
  .then(({ session, context }) => {
    if (session.activeMode === undefined) return undefined;

    return context(
      `Active SDLC mode: **${session.activeMode}**`,
      "Respect mode boundaries. Use only the tools appropriate for this phase.",
    );
  });

await runAdapter([detectMode, enforceModeGate, injectModeContext], {
  stateDir: ".ctrl-loop/sessions",
});
