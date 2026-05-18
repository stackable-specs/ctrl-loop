import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createEmptySession, createFileStore, createMemoryStore } from "./session.js";
import type { SessionState } from "./types.js";

// ---------------------------------------------------------------------------
// createEmptySession
// ---------------------------------------------------------------------------

describe("createEmptySession", () => {
  test("creates a fresh session with correct sessionId", () => {
    const session = createEmptySession("sess-001");
    expect(session.sessionId).toBe("sess-001");
    expect(session.codeEdited).toBe(false);
    expect(session.testsRan).toBe(false);
    expect(session.testsPassed).toBe(false);
    expect(session.modeLocked).toBe(false);
    expect(session.activeMode).toBeUndefined();
    expect(session.lastEditTimestamp).toBeUndefined();
    expect(session.editedFiles).toEqual([]);
    expect(session.testRuns).toEqual([]);
    expect(session.subagentHistory).toEqual([]);
    expect(session.taskHistory).toEqual([]);
    expect(session.extra).toEqual({});
  });

  test("creates independent sessions for different ids", () => {
    const s1 = createEmptySession("sess-A");
    const s2 = createEmptySession("sess-B");
    s1.editedFiles.push("foo.ts");
    expect(s2.editedFiles).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// createMemoryStore
// ---------------------------------------------------------------------------

describe("createMemoryStore", () => {
  test("returns an empty session for an unknown sessionId", () => {
    const store = createMemoryStore();
    const session = store.load("new-session");
    expect(session.sessionId).toBe("new-session");
    expect(session.codeEdited).toBe(false);
  });

  test("persists and retrieves session state", () => {
    const store = createMemoryStore();
    const session = store.load("sess-mem-001");
    session.codeEdited = true;
    session.editedFiles.push("src/foo.ts");
    store.save(session);

    const loaded = store.load("sess-mem-001");
    expect(loaded.codeEdited).toBe(true);
    expect(loaded.editedFiles).toContain("src/foo.ts");
  });

  test("isolates state between different session ids", () => {
    const store = createMemoryStore();

    const sessA = store.load("sess-A");
    sessA.codeEdited = true;
    store.save(sessA);

    const sessB = store.load("sess-B");
    expect(sessB.codeEdited).toBe(false);
  });

  test("multiple saves overwrite previous state", () => {
    const store = createMemoryStore();

    const session1 = store.load("sess-X");
    session1.codeEdited = true;
    store.save(session1);

    const session2 = store.load("sess-X");
    session2.codeEdited = false;
    store.save(session2);

    const loaded = store.load("sess-X");
    expect(loaded.codeEdited).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// createFileStore
// ---------------------------------------------------------------------------

describe("createFileStore", () => {
  function withTempDir(fn: (dir: string) => void): void {
    const dir = mkdtempSync(join(tmpdir(), "ctrl-loop-session-test-"));
    try {
      fn(dir);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  test("returns an empty session for an unknown sessionId", () => {
    withTempDir((dir) => {
      const store = createFileStore(dir);
      const session = store.load("sess-file-001");
      expect(session.sessionId).toBe("sess-file-001");
      expect(session.codeEdited).toBe(false);
    });
  });

  test("persists state to disk and loads it back", () => {
    withTempDir((dir) => {
      const store = createFileStore(dir);

      const session = store.load("sess-file-002");
      session.codeEdited = true;
      session.editedFiles.push("src/bar.ts");
      session.testsRan = true;
      session.testsPassed = true;
      store.save(session);

      const loaded = store.load("sess-file-002");
      expect(loaded.codeEdited).toBe(true);
      expect(loaded.editedFiles).toContain("src/bar.ts");
      expect(loaded.testsRan).toBe(true);
      expect(loaded.testsPassed).toBe(true);
    });
  });

  test("creates session directory automatically", () => {
    withTempDir((dir) => {
      const stateDir = join(dir, "deep", "nested", "sessions");
      const store = createFileStore(stateDir);

      const session = store.load("sess-file-003");
      session.codeEdited = true;
      store.save(session);

      const loaded = store.load("sess-file-003");
      expect(loaded.codeEdited).toBe(true);
    });
  });

  test("isolates state between different session ids", () => {
    withTempDir((dir) => {
      const store = createFileStore(dir);

      const sessA = store.load("sess-A");
      sessA.codeEdited = true;
      store.save(sessA);

      const sessB = store.load("sess-B");
      expect(sessB.codeEdited).toBe(false);
    });
  });

  test("handles corrupted state files gracefully by returning empty session", () => {
    withTempDir((dir) => {
      const sessionDir = join(dir, "sess-corrupt");
      mkdirSync(sessionDir, { recursive: true });
      const { writeFileSync } = require("node:fs") as typeof import("node:fs");
      writeFileSync(join(sessionDir, "state.json"), "INVALID JSON {{{{", "utf8");

      const store = createFileStore(dir);
      const loaded = store.load("sess-corrupt");
      expect(loaded.sessionId).toBe("sess-corrupt");
      expect(loaded.codeEdited).toBe(false);
    });
  });

  test("supports updating mode and lock state", () => {
    withTempDir((dir) => {
      const store = createFileStore(dir);

      const session = store.load("sess-mode");
      session.activeMode = "implementation";
      session.modeLocked = true;
      store.save(session);

      const loaded = store.load("sess-mode");
      expect(loaded.activeMode).toBe("implementation");
      expect(loaded.modeLocked).toBe(true);
    });
  });
});

// ---------------------------------------------------------------------------
// Type guard: SessionState extra field
// ---------------------------------------------------------------------------

describe("SessionState extra field", () => {
  test("extra field accepts arbitrary key-value pairs", () => {
    const session: SessionState = createEmptySession("sess-extra");
    session.extra.customKey = "customValue";
    session.extra.count = 42;
    expect(session.extra.customKey).toBe("customValue");
    expect(session.extra.count).toBe(42);
  });
});
