/**
 * Example 6: Rate-limit subagent spawning
 *
 * Demonstrates tracking subagent lifecycle events in session state and using
 * the `extra` bucket for arbitrary rule-managed data. The policy here caps
 * how many subagents may be active at once and how many total subagents may
 * be spawned in a single session.
 *
 * Policy:
 *   - Max 3 concurrent subagents at any point
 *   - Max 10 subagents total per session
 *   - On SubagentStart that would exceed the concurrency limit: deny
 *   - On SubagentStart that would exceed the session cap: deny
 *
 * Run:
 *   echo '<subagent-start-json>' | bun run examples/06-rate-limit-subagents.ts
 */

import { rule, runAdapter } from "../src/index.js";

const MAX_CONCURRENT = 3;
const MAX_TOTAL = 10;

// ---------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------

// Note: trackSubagentStart and trackSubagentStop must run BEFORE the guard
// rules so the counters in session.extra are up-to-date when the guards run.
// Rule order matters — the engine evaluates rules in declaration order and
// resolves conflicts by precedence, but side-effecting rules must come first.

const trackSubagentStart = rule("track-subagent-start")
  .on("SubagentStart")
  .then(({ event, session }) => {
    session.subagentHistory.push({
      eventKind: "SubagentStart",
      agentId: event.agentId,
      agentType: event.agentType,
      transcriptPath: event.agentTranscriptPath,
      timestamp: Date.now(),
    });

    const current =
      (session.extra.activeSubagentCount as number | undefined) ?? 0;
    session.extra.activeSubagentCount = current + 1;

    return undefined;
  });

const trackSubagentStop = rule("track-subagent-stop")
  .on("SubagentStop")
  .then(({ event, session }) => {
    session.subagentHistory.push({
      eventKind: "SubagentStop",
      agentId: event.agentId,
      agentType: event.agentType,
      transcriptPath: event.agentTranscriptPath,
      timestamp: Date.now(),
    });

    const current =
      (session.extra.activeSubagentCount as number | undefined) ?? 1;
    session.extra.activeSubagentCount = Math.max(0, current - 1);

    return undefined;
  });

const enforceSubagentConcurrencyLimit = rule("enforce-subagent-concurrency")
  .description(
    `Block SubagentStart when more than ${MAX_CONCURRENT} subagents are already running`,
  )
  .on("SubagentStart")
  .then(({ session, deny }) => {
    const current =
      (session.extra.activeSubagentCount as number | undefined) ?? 0;

    if (current >= MAX_CONCURRENT) {
      return deny(
        `Concurrency limit reached: ${current}/${MAX_CONCURRENT} subagents are active. Wait for one to finish before spawning another.`,
      );
    }

    return undefined;
  });

const enforceSubagentSessionCap = rule("enforce-subagent-session-cap")
  .description(
    `Block SubagentStart once ${MAX_TOTAL} subagents have been spawned in this session`,
  )
  .on("SubagentStart")
  .then(({ session, deny }) => {
    const total = session.subagentHistory.filter(
      (e) => e.eventKind === "SubagentStart",
    ).length;

    if (total >= MAX_TOTAL) {
      return deny(
        `Session subagent cap reached: ${total} subagents have been spawned (limit: ${MAX_TOTAL}).`,
      );
    }

    return undefined;
  });

await runAdapter(
  [
    trackSubagentStart,
    trackSubagentStop,
    enforceSubagentConcurrencyLimit,
    enforceSubagentSessionCap,
  ],
  { stateDir: ".ctrl-loop/sessions" },
);
