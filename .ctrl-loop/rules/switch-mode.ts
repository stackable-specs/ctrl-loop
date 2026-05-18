import { rule } from "../../src/index.js";
import type { SdlcMode } from "../../src/index.js";

const VALID_MODES: ReadonlySet<string> = new Set([
  "planning",
  "design",
  "implementation",
  "testing",
  "verification",
  "review",
  "release",
]);

export const modeSwitch = rule("mode-switch")
  .on("UserPromptSubmit")
  .then(({ event, session, deny, allow, context }) => {
    const prompt =
      typeof event.raw.prompt === "string" ? event.raw.prompt.trim() : "";
    const match = /^ctrl-loop\s+mode\s+(\S+)$/i.exec(prompt);
    if (!match) return undefined;

    const requested = match[1]!.toLowerCase();

    if (!VALID_MODES.has(requested)) {
      return deny(
        `Unknown mode "${requested}". Valid modes: ${[...VALID_MODES].join(", ")}.`,
      );
    }

    session.activeMode = requested as SdlcMode;
    return allow(context(`Mode switched to: ${requested}.`));
  });
