import type { EventKind, NormalizedEvent, ToolPhase } from "./types.js";

// ---------------------------------------------------------------------------
// Raw payload shape (Claude hook JSON)
// ---------------------------------------------------------------------------

type RawPayload = Readonly<Record<string, unknown>>;

function getString(obj: RawPayload, key: string): string | undefined {
  const value = obj[key];
  return typeof value === "string" ? value : undefined;
}

function getBoolean(obj: RawPayload, key: string): boolean {
  const value = obj[key];
  return value === true;
}

function getObject(obj: RawPayload, key: string): Readonly<Record<string, unknown>> | undefined {
  const value = obj[key];
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Readonly<Record<string, unknown>>;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Event kind resolution
// ---------------------------------------------------------------------------

const EVENT_KIND_MAP: Readonly<Record<string, EventKind>> = {
  SessionStart: "SessionStart",
  UserPromptSubmit: "UserPromptSubmit",
  PreToolUse: "PreToolUse",
  PostToolUse: "PostToolUse",
  PostToolUseFailure: "PostToolUseFailure",
  Stop: "Stop",
  SubagentStart: "SubagentStart",
  SubagentStop: "SubagentStop",
  TaskCreated: "TaskCreated",
  TaskCompleted: "TaskCompleted",
  PermissionRequest: "PermissionRequest",
  PermissionDenied: "PermissionDenied",
};

function resolveEventKind(hookEventName: string | undefined): EventKind {
  if (hookEventName === undefined) {
    return "Unknown";
  }
  return EVENT_KIND_MAP[hookEventName] ?? "Unknown";
}

// ---------------------------------------------------------------------------
// Tool phase resolution
// ---------------------------------------------------------------------------

function resolveToolPhase(kind: EventKind): ToolPhase | undefined {
  switch (kind) {
    case "PreToolUse":
      return "pre";
    case "PostToolUse":
      return "post";
    case "PostToolUseFailure":
      return "postFailure";
    default:
      return undefined;
  }
}

// ---------------------------------------------------------------------------
// Main normalizer
// ---------------------------------------------------------------------------

/**
 * Converts a raw Claude hook JSON payload into a NormalizedEvent.
 *
 * Never throws — unknown or malformed fields are treated as absent.
 * The raw payload is always preserved verbatim in event.raw.
 */
export function normalizeEvent(raw: RawPayload): NormalizedEvent {
  const hookEventName = getString(raw, "hook_event_name");
  const kind = resolveEventKind(hookEventName);
  const phase = resolveToolPhase(kind);

  const sessionId = getString(raw, "session_id") ?? "unknown";
  const toolName = getString(raw, "tool_name");
  const toolInput = getObject(raw, "tool_input") ?? {};
  const toolResponseRaw = raw.tool_response;
  const toolResponse =
    typeof toolResponseRaw === "string"
      ? toolResponseRaw
      : toolResponseRaw !== undefined
        ? JSON.stringify(toolResponseRaw)
        : undefined;

  const tool =
    phase !== undefined
      ? {
          name: toolName ?? "unknown",
          input: toolInput,
          response: toolResponse,
          phase,
        }
      : undefined;

  return {
    kind,
    sessionId,
    tool,
    lastAssistantMessage: getString(raw, "last_assistant_message"),
    isSubagent: getBoolean(raw, "is_subagent"),
    agentId: getString(raw, "agent_id"),
    agentType: getString(raw, "agent_type"),
    agentTranscriptPath: getString(raw, "agent_transcript_path"),
    raw,
  };
}
