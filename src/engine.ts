import { resolveDecisions } from "./precedence.js";
import type {
  CacheScope,
  Decision,
  EngineConfig,
  FactAccessor,
  FactProviderRegistration,
  NormalizedEvent,
  RuleDefinition,
  SessionState,
} from "./types.js";

// ---------------------------------------------------------------------------
// Timeout helper
// ---------------------------------------------------------------------------

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise<T | null>((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
    );
  });
}

// ---------------------------------------------------------------------------
// Fact accessor implementation
// ---------------------------------------------------------------------------

function buildFactAccessor(
  registrations: ReadonlyArray<FactProviderRegistration>,
  event: NormalizedEvent,
  session: SessionState,
): FactAccessor {
  const eventCache = new Map<string, unknown>();
  const sessionCache = new Map<string, unknown>();

  return {
    async get(name: string): Promise<unknown> {
      const registration = registrations.find((r) => r.name === name);
      if (registration === undefined) {
        return undefined;
      }

      const cache: Map<string, unknown> =
        registration.scope === "event" ? eventCache : sessionCache;

      if (cache.has(name)) {
        return cache.get(name);
      }

      try {
        const result = await Promise.resolve(registration.provider(event, session));
        cache.set(name, result);
        return result;
      } catch {
        if (registration.onFailure === "throw") {
          throw new Error(`Fact provider "${name}" failed`);
        }
        cache.set(name, undefined);
        return undefined;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Rule evaluation
// ---------------------------------------------------------------------------

const DEFAULT_RULE_TIMEOUT_MS = 5000;

async function evaluateRule(
  rule: RuleDefinition,
  event: NormalizedEvent,
  session: SessionState,
  facts: FactAccessor,
  defaultTimeoutMs: number,
): Promise<Decision | undefined> {
  // Scope filter: skip if rule specifies events and this event isn't in the list
  if (rule.events !== undefined && rule.events.length > 0) {
    if (!rule.events.includes(event.kind)) {
      return undefined;
    }
  }

  const timeoutMs = rule.timeoutMs ?? defaultTimeoutMs;

  try {
    const resultPromise = Promise.resolve(rule.handler(event, session, facts));
    const result = await withTimeout(resultPromise, timeoutMs);

    if (result === null) {
      // Timed out — apply failure policy
      const failureKind = rule.onTimeout ?? "noop";
      switch (failureKind) {
        case "deny":
          return { kind: "deny", reason: `Rule "${rule.id}" timed out` };
        case "allow":
          return { kind: "allow" };
        case "noop":
          return undefined;
        default: {
          const _exhaustive: never = failureKind;
          return _exhaustive;
        }
      }
    }

    return result ?? undefined;
  } catch {
    // Errors from rules are treated as noop by default
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// Engine class
// ---------------------------------------------------------------------------

export class Engine {
  private readonly config: EngineConfig;

  constructor(config: EngineConfig) {
    this.config = config;
  }

  /**
   * Evaluates all matching rules against the given event and session,
   * then resolves conflicts by precedence.
   *
   * @param event - The normalized event to process.
   * @param session - The current session state (mutated by rules if needed).
   * @returns The resolved decision.
   */
  async process(event: NormalizedEvent, session: SessionState): Promise<Decision> {
    const registrations: ReadonlyArray<FactProviderRegistration> = this.config.factProviders ?? [];
    const defaultTimeoutMs = this.config.defaultTimeoutMs ?? DEFAULT_RULE_TIMEOUT_MS;

    const facts = buildFactAccessor(registrations, event, session);

    // Evaluate all rules in stable order
    const decisionsPromises = this.config.rules.map((rule) =>
      evaluateRule(rule, event, session, facts, defaultTimeoutMs),
    );

    const rawResults = await Promise.all(decisionsPromises);

    // Collect defined decisions (rules that had an opinion)
    const decisions: Decision[] = [];
    for (const result of rawResults) {
      if (result !== undefined) {
        decisions.push(result);
      }
    }

    return resolveDecisions(decisions);
  }
}

// Re-export for convenience
export type { CacheScope };
