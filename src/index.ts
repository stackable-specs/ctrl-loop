/**
 * Public API for the ctrl-loop policy engine.
 */

// Core engine
export { Engine } from "./engine.js";

// Fluent rule DSL
export { rule, RuleBuilder, matchesGlob } from "./rule.js";
export type { FluentHandler, FluentHandlerContext, FluentPredicate } from "./rule.js";

// Adapter
export { runAdapter } from "./adapter.js";
export type { AdapterOptions } from "./adapter.js";

// Normalizer
export { normalizeEvent } from "./normalizer.js";

// Session state
export {
  createEmptySession,
  createFileStore,
  createMemoryStore,
} from "./session.js";
export type { SessionStore } from "./session.js";

// Precedence
export { DEFAULT_PRECEDENCE, rankOf, resolveDecisions } from "./precedence.js";

// All types
export type {
  AdapterOutput,
  AskDecision,
  BlockDecision,
  CacheScope,
  ContextDecision,
  Decision,
  DecisionKind,
  DeferDecision,
  DenyDecision,
  AllowDecision,
  ModifyInputDecision,
  NoopDecision,
  EngineConfig,
  EventKind,
  ExitCodes,
  FactAccessor,
  FactProvider,
  FactProviderRegistration,
  HookSpecificOutput,
  NormalizedEvent,
  RuleDefinition,
  RuleHandler,
  SdlcMode,
  SessionState,
  SubagentEntry,
  TaskEntry,
  TestRunEntry,
  ToolPhase,
  VerbosityLevel,
} from "./types.js";
export { DEFAULT_EXIT_CODES } from "./types.js";
