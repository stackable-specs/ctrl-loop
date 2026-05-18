/**
 * Example 4: Modify tool input before execution
 *
 * Demonstrates modifyInput — rules can rewrite a tool's parameters
 * before Claude Code executes them. This is useful for:
 *   - Enforcing timeouts on Bash commands
 *   - Injecting required flags (--no-interaction, --ci)
 *   - Stripping sensitive arguments before they reach the tool
 *
 * Run:
 *   echo '<pre-tool-use-json>' | bun run examples/04-modify-input.ts
 */

import { rule, runAdapter } from "../src/index.js";

const MAX_BASH_TIMEOUT_MS = 30_000;

const enforceBashTimeout = rule("enforce-bash-timeout")
  .description("Cap every Bash command at 30 seconds to prevent hung processes")
  .on("PreToolUse")
  .tool("Bash")
  .then(({ event, modifyInput }) => {
    const input = event.tool!.input;
    const currentTimeout = input.timeout;

    if (
      typeof currentTimeout !== "number" ||
      currentTimeout > MAX_BASH_TIMEOUT_MS
    ) {
      return modifyInput(
        { ...input, timeout: MAX_BASH_TIMEOUT_MS },
        `Timeout capped at ${MAX_BASH_TIMEOUT_MS / 1000}s by policy.`,
      );
    }

    return undefined;
  });

// Non-global for predicate test; global for the replacement scan
const CREDENTIAL_TEST =
  /\b(?:AWS_SECRET_ACCESS_KEY|AWS_ACCESS_KEY_ID|GOOGLE_APPLICATION_CREDENTIALS|GITHUB_TOKEN)=[^\s"']*/;
const CREDENTIAL_REPLACE =
  /\b(AWS_SECRET_ACCESS_KEY|AWS_ACCESS_KEY_ID|GOOGLE_APPLICATION_CREDENTIALS|GITHUB_TOKEN)=[^\s"']*/g;

const stripSensitiveEnvVars = rule("strip-sensitive-env-vars")
  .description("Remove AWS/GCP credential env vars from Bash commands")
  .on("PreToolUse")
  .tool("Bash")
  .when(({ event }) =>
    CREDENTIAL_TEST.test(String(event.tool?.input.command ?? "")),
  )
  .then(({ event, modifyInput }) => {
    const input = event.tool!.input;
    const command = String(input.command);
    const cleaned = command.replace(CREDENTIAL_REPLACE, "$1=<REDACTED>");

    return modifyInput(
      { ...input, command: cleaned },
      "Credential values have been redacted by policy before command execution.",
    );
  });

const addCiFlagToPackageInstall = rule("add-ci-flag-to-npm")
  .description("Ensure npm install runs with --ci for reproducible installs")
  .on("PreToolUse")
  .tool("Bash")
  .when(({ event }) =>
    /^\s*npm\s+install\s*$/.test(String(event.tool?.input.command ?? "")),
  )
  .then(({ event, modifyInput }) => {
    const input = event.tool!.input;
    const command = String(input.command).replace("npm install", "npm ci");

    return modifyInput(
      { ...input, command },
      "npm install replaced with npm ci for reproducible dependency resolution.",
    );
  });

await runAdapter(
  [enforceBashTimeout, stripSensitiveEnvVars, addCiFlagToPackageInstall],
  {
    stateDir: ".ctrl-loop/sessions",
  },
);
