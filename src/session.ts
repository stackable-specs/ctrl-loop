import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { SessionState } from "./types.js";

// ---------------------------------------------------------------------------
// Default factory
// ---------------------------------------------------------------------------

export function createEmptySession(sessionId: string): SessionState {
  return {
    sessionId,
    codeEdited: false,
    editedFiles: [],
    lastEditTimestamp: undefined,
    testsRan: false,
    testsPassed: false,
    testRuns: [],
    activeMode: undefined,
    modeLocked: false,
    subagentHistory: [],
    taskHistory: [],
    extra: {},
  };
}

// ---------------------------------------------------------------------------
// In-memory store (for testing)
// ---------------------------------------------------------------------------

export interface SessionStore {
  load(sessionId: string): SessionState;
  save(state: SessionState): void;
}

export function createMemoryStore(): SessionStore {
  const store = new Map<string, SessionState>();

  return {
    load(sessionId: string): SessionState {
      const existing = store.get(sessionId);
      if (existing !== undefined) {
        return existing;
      }
      const fresh = createEmptySession(sessionId);
      store.set(sessionId, fresh);
      return fresh;
    },
    save(state: SessionState): void {
      store.set(state.sessionId, state);
    },
  };
}

// ---------------------------------------------------------------------------
// File-based store (production)
// Uses sync node:fs APIs because session state must be accessible inside
// rule handlers without forcing every handler to be async.
// ---------------------------------------------------------------------------

export function createFileStore(stateDir: string): SessionStore {
  function sessionPath(sessionId: string): string {
    return join(stateDir, sessionId, "state.json");
  }

  function ensureDir(sessionId: string): void {
    const dir = join(stateDir, sessionId);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
  }

  return {
    load(sessionId: string): SessionState {
      const filePath = sessionPath(sessionId);
      if (!existsSync(filePath)) {
        return createEmptySession(sessionId);
      }
      try {
        const raw = readFileSync(filePath, "utf8");
        const parsed: unknown = JSON.parse(raw);
        // Merge with defaults to handle schema evolution gracefully
        if (typeof parsed === "object" && parsed !== null) {
          return { ...createEmptySession(sessionId), ...(parsed as Partial<SessionState>) };
        }
        return createEmptySession(sessionId);
      } catch {
        return createEmptySession(sessionId);
      }
    },
    save(state: SessionState): void {
      ensureDir(state.sessionId);
      const filePath = sessionPath(state.sessionId);
      writeFileSync(filePath, JSON.stringify(state, undefined, 2), "utf8");
    },
  };
}
