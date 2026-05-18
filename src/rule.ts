import type {
  AllowDecision,
  AskDecision,
  BlockDecision,
  ContextDecision,
  Decision,
  DeferDecision,
  DenyDecision,
  EventKind,
  FactAccessor,
  ModifyInputDecision,
  NoopDecision,
  NormalizedEvent,
  RuleDefinition,
  SdlcMode,
  SessionState,
} from "./types.js";

// ---------------------------------------------------------------------------
// Glob matching
// ---------------------------------------------------------------------------

export function matchesGlob(filePath: string, pattern: string): boolean {
  const re = pattern
    .replace(/[.+^${}()|[\]\\]/g, "\\$&") // escape regex metacharacters
    .replace(/\*\*/g, "\x00")              // placeholder for **
    .replace(/\*/g, "[^/]*")               // * = non-separator wildcard
    .replace(/\?/g, "[^/]")                // ? = single non-separator char
    .replace(/\x00\//g, "(?:.+/)?")        // **/ = optional path prefix
    .replace(/\x00/g, ".*");               // ** = anything
  return new RegExp(`^${re}$`).test(filePath.replace(/\\/g, "/"));
}

// ---------------------------------------------------------------------------
// Fluent handler types
// ---------------------------------------------------------------------------

export type FluentHandlerContext = {
  readonly event: NormalizedEvent;
  readonly session: SessionState;
  readonly facts: FactAccessor;
  readonly deny: (reason: string) => DenyDecision;
  readonly ask: (reason: string) => AskDecision;
  readonly defer: (reason: string) => DeferDecision;
  readonly block: (reason: string) => BlockDecision;
  readonly allow: (ctx?: ContextDecision) => AllowDecision;
  readonly context: (...lines: string[]) => ContextDecision;
  readonly modifyInput: (
    updatedInput: Readonly<Record<string, unknown>>,
    ...contextLines: string[]
  ) => ModifyInputDecision;
  readonly noop: () => NoopDecision;
};

export type FluentHandler = (
  ctx: FluentHandlerContext,
) => Decision | undefined | Promise<Decision | undefined>;

export type FluentPredicate = (ctx: {
  readonly event: NormalizedEvent;
  readonly session: SessionState;
}) => boolean | Promise<boolean>;

// ---------------------------------------------------------------------------
// Decision helpers (shared across all rule handlers via spread)
// ---------------------------------------------------------------------------

const HELPERS = {
  deny: (reason: string): DenyDecision => ({ kind: "deny", reason }),
  ask: (reason: string): AskDecision => ({ kind: "ask", reason }),
  defer: (reason: string): DeferDecision => ({ kind: "defer", reason }),
  block: (reason: string): BlockDecision => ({ kind: "block", reason }),
  context: (...lines: string[]): ContextDecision => ({ kind: "context", contextLines: lines }),
  allow: (ctx?: ContextDecision): AllowDecision =>
    ctx ? { kind: "allow", additionalContext: ctx.contextLines } : { kind: "allow" },
  modifyInput: (
    updatedInput: Readonly<Record<string, unknown>>,
    ...contextLines: string[]
  ): ModifyInputDecision => ({
    kind: "modifyInput",
    updatedInput,
    ...(contextLines.length ? { contextLines } : {}),
  }),
  noop: (): NoopDecision => ({ kind: "noop" }),
} as const;

// ---------------------------------------------------------------------------
// Builder spec (immutable accumulator)
// ---------------------------------------------------------------------------

type Spec = {
  readonly id: string;
  readonly description?: string;
  readonly events: ReadonlyArray<EventKind>;
  readonly tools: ReadonlyArray<string>;
  readonly modes: ReadonlyArray<SdlcMode>;
  readonly paths: ReadonlyArray<string>;
  readonly excludePaths: ReadonlyArray<string>;
  readonly predicates: ReadonlyArray<FluentPredicate>;
  readonly timeoutMs?: number;
  readonly onTimeout?: "noop" | "deny" | "allow";
};

function compile(spec: Spec, handler: FluentHandler): RuleDefinition {
  return {
    id: spec.id,
    ...(spec.description ? { description: spec.description } : {}),
    ...(spec.events.length ? { events: [...spec.events] } : {}),
    ...(spec.timeoutMs !== undefined ? { timeoutMs: spec.timeoutMs } : {}),
    ...(spec.onTimeout ? { onTimeout: spec.onTimeout } : {}),
    handler: async (event: NormalizedEvent, session: SessionState, facts: FactAccessor) => {
      if (spec.tools.length && !spec.tools.includes(event.tool?.name ?? "")) return undefined;

      if (spec.modes.length) {
        const m = session.activeMode;
        if (m === undefined || !spec.modes.includes(m)) return undefined;
      }

      const fp = (event.tool?.input.file_path ?? event.tool?.input.path) as string | undefined;
      if (spec.paths.length && (fp === undefined || !spec.paths.some((p) => matchesGlob(fp, p)))) return undefined;
      if (spec.excludePaths.length && fp !== undefined && spec.excludePaths.some((p) => matchesGlob(fp, p))) return undefined;

      for (const pred of spec.predicates) {
        if (!(await Promise.resolve(pred({ event, session })))) return undefined;
      }

      return handler({ event, session, facts, ...HELPERS });
    },
  };
}

// ---------------------------------------------------------------------------
// Fluent rule builder
// ---------------------------------------------------------------------------

export class RuleBuilder {
  constructor(private readonly spec: Spec) {}

  description(text: string): RuleBuilder { return new RuleBuilder({ ...this.spec, description: text }); }
  on(...events: EventKind[]): RuleBuilder { return new RuleBuilder({ ...this.spec, events: [...this.spec.events, ...events] }); }
  tool(...names: string[]): RuleBuilder { return this.tools(...names); }
  tools(...names: string[]): RuleBuilder { return new RuleBuilder({ ...this.spec, tools: [...this.spec.tools, ...names] }); }
  mode(...modes: SdlcMode[]): RuleBuilder { return new RuleBuilder({ ...this.spec, modes: [...this.spec.modes, ...modes] }); }
  paths(...patterns: string[]): RuleBuilder { return new RuleBuilder({ ...this.spec, paths: [...this.spec.paths, ...patterns] }); }
  excludePaths(...patterns: string[]): RuleBuilder { return new RuleBuilder({ ...this.spec, excludePaths: [...this.spec.excludePaths, ...patterns] }); }
  when(pred: FluentPredicate): RuleBuilder { return new RuleBuilder({ ...this.spec, predicates: [...this.spec.predicates, pred] }); }
  timeout(ms: number): RuleBuilder { return new RuleBuilder({ ...this.spec, timeoutMs: ms }); }
  onTimeout(policy: "noop" | "deny" | "allow"): RuleBuilder { return new RuleBuilder({ ...this.spec, onTimeout: policy }); }
  then(handler: FluentHandler): RuleDefinition { return compile(this.spec, handler); }
}

/**
 * Creates a fluent rule builder.
 *
 * @example
 * rule("deny-rm-rf")
 *   .on("PreToolUse")
 *   .tool("Bash")
 *   .when(({ event }) => /rm\s+-rf/.test(String(event.tool?.input.command ?? "")))
 *   .then(({ deny }) => deny("Destructive rm command is blocked."))
 */
export function rule(id: string): RuleBuilder {
  return new RuleBuilder({ id, events: [], tools: [], modes: [], paths: [], excludePaths: [], predicates: [] });
}
