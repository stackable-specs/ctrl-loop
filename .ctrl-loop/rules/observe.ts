import { appendFileSync } from "node:fs";
import { rule } from "../../src/index.js";
import type { NormalizedEvent, SessionState } from "../../src/index.js";

type Mode = "info" | "debug" | "log";

const TEXT_LOG = ".ctrl-loop/debug.log";
const NDJSON_LOG = ".ctrl-loop/events.ndjson";

const MODE: Mode = (() => {
  const v = (process.env.CTRL_LOOP_LOG ?? "info").toLowerCase();
  if (v === "debug" || v === "log") return v;
  return "info";
})();

function logText(level: "info" | "debug", msg: string): void {
  if (level === "debug" && MODE !== "debug") return;
  appendFileSync(
    TEXT_LOG,
    `[${new Date().toISOString()}] [${level.toUpperCase()}] ${msg}\n`,
  );
}

function logRecord(event: NormalizedEvent, session: SessionState): void {
  const record = {
    ts: new Date().toISOString(),
    event: event.kind,
    ...(event.tool ? { tool: event.tool.name, phase: event.tool.phase } : {}),
    sessionId: event.sessionId,
    ...(event.isSubagent
      ? { isSubagent: true, agentType: event.agentType, agentId: event.agentId }
      : {}),
    session: {
      codeEdited: session.codeEdited,
      editedFiles: session.editedFiles,
      testsRan: session.testsRan,
      testsPassed: session.testsPassed,
      mode: session.activeMode ?? null,
    },
  };
  appendFileSync(NDJSON_LOG, JSON.stringify(record) + "\n");
}

export const observe = rule("observe").then(({ event, session, noop }) => {
  if (MODE === "log") {
    logRecord(event, session);
    return noop();
  }

  logText(
    "info",
    `EVENT ${event.kind}` +
      (event.tool
        ? `  tool=${event.tool.name}  phase=${event.tool.phase}`
        : "") +
      `  session=${event.sessionId}` +
      (event.isSubagent
        ? `  subagent=${event.agentType ?? event.agentId}`
        : ""),
  );

  logText(
    "debug",
    `SESSION codeEdited=${session.codeEdited}` +
      ` testsRan=${session.testsRan} testsPassed=${session.testsPassed}` +
      ` mode=${session.activeMode ?? "none"}` +
      ` editedFiles=[${session.editedFiles.join(", ")}]`,
  );

  logText("debug", `RAW ${JSON.stringify(event.raw)}`);

  return noop();
});
