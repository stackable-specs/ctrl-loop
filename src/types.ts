/**
 * Core types for the ctrl-loop policy engine.
 */

// ---------------------------------------------------------------------------
// Event kinds
// ---------------------------------------------------------------------------

export type EventKind =
  | "SessionStart"
  | "UserPromptSubmit"
  | "PreToolUse"
  | "PostToolUse"
  | "PostToolUseFailure"
  | "Stop"
  | "SubagentStart"
  | "SubagentStop"
  | "TaskCreated"
  | "TaskCompleted"
  | "PermissionRequest"
  | "PermissionDenied"
  | "Unknown";

export type ToolPhase = "pre" | "post" | "postFailure";

// ---------------------------------------------------------------------------
// Decision kinds
// ---------------------------------------------------------------------------

export type DecisionKind =
  | "deny"
  | "ask"
  | "defer"
  | "block"
  | "modifyInput"
  | "context"
  | "allow"
  | "noop";

// ---------------------------------------------------------------------------
// Normalized event
// ---------------------------------------------------------------------------

interface ToolContext {
  readonly name: string;
  readonly input: Readonly<Record<string, unknown>>;
  readonly response: string | undefined;
  readonly phase: ToolPhase;
}

export interface NormalizedEvent {
  readonly kind: EventKind;
  readonly sessionId: string;
  readonly tool: ToolContext | undefined;
  readonly lastAssistantMessage: string | undefined;
  readonly isSubagent: boolean;
  readonly agentId: string | undefined;
  readonly agentType: string | undefined;
  readonly agentTranscriptPath: string | undefined;
  /** Original unmodified Claude hook payload. */
  readonly raw: Readonly<Record<string, unknown>>;
}

// ---------------------------------------------------------------------------
// Decisions
// ---------------------------------------------------------------------------

export interface DenyDecision {
  readonly kind: "deny";
  readonly reason: string;
}

export interface AskDecision {
  readonly kind: "ask";
  readonly reason: string;
}

export interface DeferDecision {
  readonly kind: "defer";
  readonly reason: string;
}

export interface BlockDecision {
  readonly kind: "block";
  readonly reason: string;
}

export interface AllowDecision {
  readonly kind: "allow";
  readonly reason?: string;
  readonly additionalContext?: ReadonlyArray<string>;
}

export interface NoopDecision {
  readonly kind: "noop";
}

export interface ModifyInputDecision {
  readonly kind: "modifyInput";
  readonly updatedInput: Readonly<Record<string, unknown>>;
  readonly contextLines?: ReadonlyArray<string>;
  readonly reason?: string;
}

export interface ContextDecision {
  readonly kind: "context";
  readonly contextLines: ReadonlyArray<string>;
  readonly reason?: string;
}

export type Decision =
  | DenyDecision
  | AskDecision
  | DeferDecision
  | BlockDecision
  | AllowDecision
  | NoopDecision
  | ModifyInputDecision
  | ContextDecision;

// ---------------------------------------------------------------------------
// Session state
// ---------------------------------------------------------------------------

export interface SubagentEntry {
  readonly eventKind: "SubagentStart" | "SubagentStop";
  readonly agentId: string | undefined;
  readonly agentType: string | undefined;
  readonly transcriptPath: string | undefined;
  readonly timestamp: number;
}

export interface TaskEntry {
  readonly eventKind: "TaskCreated" | "TaskCompleted";
  readonly taskId: string | undefined;
  readonly subject: string | undefined;
  readonly timestamp: number;
}

export interface TestRunEntry {
  readonly command: string;
  readonly passed: boolean;
  readonly outputSummary: string;
  readonly timestamp: number;
}

export type SdlcMode =
  | "planning"
  | "design"
  | "implementation"
  | "testing"
  | "verification"
  | "review"
  | "release";

export interface SessionState {
  readonly sessionId: string;
  codeEdited: boolean;
  editedFiles: string[];
  lastEditTimestamp: number | undefined;
  testsRan: boolean;
  testsPassed: boolean;
  testRuns: TestRunEntry[];
  activeMode: SdlcMode | undefined;
  modeLocked: boolean;
  subagentHistory: SubagentEntry[];
  taskHistory: TaskEntry[];
  /** Arbitrary rule-managed keys */
  readonly extra: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Rule definition
// ---------------------------------------------------------------------------

export type RuleHandler = (
  event: NormalizedEvent,
  session: SessionState,
  facts: FactAccessor,
) => Promise<Decision | undefined> | Decision | undefined;

export interface RuleDefinition {
  readonly id: string;
  readonly description?: string;
  readonly events?: ReadonlyArray<EventKind>;
  readonly timeoutMs?: number;
  readonly onTimeout?: "noop" | "deny" | "allow";
  readonly handler: RuleHandler;
}

// ---------------------------------------------------------------------------
// Fact providers
// ---------------------------------------------------------------------------

export type FactProvider = (
  event: NormalizedEvent,
  session: SessionState,
) => Promise<unknown> | unknown;

export type CacheScope = "event" | "session";

export interface FactProviderRegistration {
  readonly name: string;
  readonly scope: CacheScope;
  readonly provider: FactProvider;
  readonly onFailure?: "undefined" | "throw";
}

export interface FactAccessor {
  get(name: string): Promise<unknown>;
}

// ---------------------------------------------------------------------------
// Exit codes
// ---------------------------------------------------------------------------

export interface ExitCodes {
  readonly success: number;
  readonly policyBlock: number;
  readonly runtimeError: number;
}

export const DEFAULT_EXIT_CODES: ExitCodes = {
  success: 0,
  policyBlock: 2,
  runtimeError: 1,
};

// ---------------------------------------------------------------------------
// Engine config
// ---------------------------------------------------------------------------

export interface EngineConfig {
  readonly rules: ReadonlyArray<RuleDefinition>;
  readonly factProviders?: ReadonlyArray<FactProviderRegistration>;
  readonly defaultTimeoutMs?: number;
}

// ---------------------------------------------------------------------------
// Adapter output
// ---------------------------------------------------------------------------

export interface HookSpecificOutput {
  readonly hookEventName: string;
  readonly permissionDecision?: "allow" | "deny" | "ask" | "defer";
  readonly permissionDecisionReason?: string;
  readonly updatedInput?: Readonly<Record<string, unknown>>;
  readonly additionalContext?: string;
}

export interface AdapterOutput {
  readonly hookSpecificOutput: HookSpecificOutput;
}

// ---------------------------------------------------------------------------
// Verbosity levels
// ---------------------------------------------------------------------------

export type VerbosityLevel = "off" | "info" | "debug";
