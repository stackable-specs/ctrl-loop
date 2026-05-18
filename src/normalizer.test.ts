import { describe, expect, test } from "bun:test";
import { normalizeEvent } from "./normalizer.js";

describe("normalizeEvent", () => {
  test("normalizes a PreToolUse event", () => {
    const raw = {
      hook_event_name: "PreToolUse",
      session_id: "sess-abc",
      tool_name: "Bash",
      tool_input: { command: "ls -la" },
    };
    const event = normalizeEvent(raw);
    expect(event.kind).toBe("PreToolUse");
    expect(event.sessionId).toBe("sess-abc");
    expect(event.tool).toBeDefined();
    expect(event.tool?.name).toBe("Bash");
    expect(event.tool?.input).toEqual({ command: "ls -la" });
    expect(event.tool?.phase).toBe("pre");
    expect(event.raw).toBe(raw);
  });

  test("normalizes a PostToolUse event with response", () => {
    const raw = {
      hook_event_name: "PostToolUse",
      session_id: "sess-abc",
      tool_name: "Read",
      tool_input: { file_path: "/tmp/foo.ts" },
      tool_response: "file contents here",
    };
    const event = normalizeEvent(raw);
    expect(event.kind).toBe("PostToolUse");
    expect(event.tool?.phase).toBe("post");
    expect(event.tool?.response).toBe("file contents here");
  });

  test("normalizes PostToolUseFailure phase", () => {
    const raw = {
      hook_event_name: "PostToolUseFailure",
      session_id: "sess-abc",
      tool_name: "Bash",
      tool_input: {},
    };
    const event = normalizeEvent(raw);
    expect(event.kind).toBe("PostToolUseFailure");
    expect(event.tool?.phase).toBe("postFailure");
  });

  test("normalizes a Stop event with lastAssistantMessage", () => {
    const raw = {
      hook_event_name: "Stop",
      session_id: "sess-xyz",
      last_assistant_message: "I have completed the task.",
    };
    const event = normalizeEvent(raw);
    expect(event.kind).toBe("Stop");
    expect(event.lastAssistantMessage).toBe("I have completed the task.");
    expect(event.tool).toBeUndefined();
  });

  test("normalizes subagent fields", () => {
    const raw = {
      hook_event_name: "SubagentStart",
      session_id: "sess-abc",
      is_subagent: true,
      agent_id: "agent-001",
      agent_type: "code",
      agent_transcript_path: "/tmp/transcript.jsonl",
    };
    const event = normalizeEvent(raw);
    expect(event.kind).toBe("SubagentStart");
    expect(event.isSubagent).toBe(true);
    expect(event.agentId).toBe("agent-001");
    expect(event.agentType).toBe("code");
    expect(event.agentTranscriptPath).toBe("/tmp/transcript.jsonl");
  });

  test("defaults isSubagent to false when absent", () => {
    const raw = { hook_event_name: "SessionStart", session_id: "sess-abc" };
    const event = normalizeEvent(raw);
    expect(event.isSubagent).toBe(false);
  });

  test("treats unknown hook_event_name as Unknown kind", () => {
    const raw = { hook_event_name: "FutureEvent", session_id: "sess-abc" };
    const event = normalizeEvent(raw);
    expect(event.kind).toBe("Unknown");
  });

  test("treats missing hook_event_name as Unknown kind", () => {
    const raw = { session_id: "sess-abc" };
    const event = normalizeEvent(raw);
    expect(event.kind).toBe("Unknown");
  });

  test("defaults sessionId to 'unknown' when missing", () => {
    const raw = { hook_event_name: "SessionStart" };
    const event = normalizeEvent(raw);
    expect(event.sessionId).toBe("unknown");
  });

  test("preserves raw payload verbatim", () => {
    const raw = {
      hook_event_name: "PreToolUse",
      session_id: "sess-abc",
      tool_name: "Write",
      tool_input: { file_path: "/tmp/out.ts", content: "hello" },
      extra_field: "should be in raw",
    };
    const event = normalizeEvent(raw);
    expect(event.raw).toBe(raw);
    expect(event.raw.extra_field).toBe("should be in raw");
  });

  test("tool is undefined for non-tool events", () => {
    const events = ["SessionStart", "UserPromptSubmit", "Stop"];
    for (const eventName of events) {
      const raw = { hook_event_name: eventName, session_id: "sess-abc" };
      const event = normalizeEvent(raw);
      expect(event.tool).toBeUndefined();
    }
  });

  test("serializes non-string tool_response to JSON string", () => {
    const raw = {
      hook_event_name: "PostToolUse",
      session_id: "sess-abc",
      tool_name: "Bash",
      tool_input: {},
      tool_response: { exitCode: 0, stdout: "ok" },
    };
    const event = normalizeEvent(raw);
    expect(typeof event.tool?.response).toBe("string");
  });
});
