/**
 * Example 2: Enforce test runs before the agent is allowed to stop
 *
 * Demonstrates stateful rules: PostToolUse rules update session state as
 * the agent works, and a Stop rule checks the accumulated state to decide
 * whether the session may end.
 *
 * Policy:
 *   - Track every file written or edited via Write/Edit tools
 *   - Track every Bash command that looks like a test run
 *   - When the agent tries to Stop, block it if code was edited but no tests
 *     passed since the last edit
 *
 * Run with the CLI adapter:
 *   echo '<stop-event-json>' | bun run examples/02-enforce-tests-before-stop.ts
 */

import { rule, runAdapter } from "../src/index.js";

const TEST_COMMAND =
  /\b(bun\s+test|jest|vitest|pytest|go\s+test|cargo\s+test|npm\s+test|yarn\s+test)\b/;

const trackEdits = rule("track-edits")
  .description("Record every file write/edit in session state")
  .on("PostToolUse")
  .tools("Write", "Edit")
  .then(({ event, session }) => {
    const filePath = event.tool?.input.file_path;
    if (
      typeof filePath === "string" &&
      !session.editedFiles.includes(filePath)
    ) {
      session.editedFiles.push(filePath);
    }
    session.codeEdited = true;
    session.lastEditTimestamp = Date.now();
    // Invalidate any previous test pass since we have new edits
    session.testsPassed = false;
    return undefined;
  });

const trackTestRuns = rule("track-test-runs")
  .description("Detect test commands in Bash PostToolUse and record outcomes")
  .on("PostToolUse")
  .tool("Bash")
  .when(({ event }) =>
    TEST_COMMAND.test(String(event.tool?.input.command ?? "")),
  )
  .then(({ event, session }) => {
    const command = String(event.tool?.input.command ?? "");
    const response = event.tool?.response ?? "";
    const passed = !/\bfailed\b|\bFAIL\b|\bERROR\b/.test(response);

    session.testsRan = true;
    session.testsPassed = passed;
    session.testRuns.push({
      command,
      passed,
      outputSummary: response.slice(0, 200),
      timestamp: Date.now(),
    });

    return undefined;
  });

const blockStopWithoutTests = rule("block-stop-without-tests")
  .description(
    "Prevent the agent from stopping if code was edited but tests have not passed",
  )
  .on("Stop")
  .then(({ session, block }) => {
    if (!session.codeEdited) return undefined;
    if (session.testsPassed) return undefined;

    const edited = session.editedFiles.join(", ") || "unknown files";
    const ran = session.testsRan
      ? "Tests ran but did not pass."
      : "No tests have been run.";

    return block(
      `Edited ${edited}. ${ran} Run the test suite and ensure it passes before stopping.`,
    );
  });

await runAdapter([trackEdits, trackTestRuns, blockStopWithoutTests], {
  stateDir: ".ctrl-loop/sessions",
});
