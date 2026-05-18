import type { Decision, DecisionKind } from "./types.js";

/**
 * Default precedence order for resolving conflicting decisions.
 * Higher index = lower precedence. Index 0 wins.
 */
export const DEFAULT_PRECEDENCE: ReadonlyArray<DecisionKind> = [
  "deny",
  "ask",
  "defer",
  "block",
  "modifyInput",
  "context",
  "allow",
  "noop",
];

/**
 * Returns the precedence rank of a decision kind.
 * Lower number = higher precedence.
 * Unknown kinds are ranked below noop (i.e., beyond the array length).
 */
export function rankOf(kind: DecisionKind, precedence: ReadonlyArray<DecisionKind>): number {
  const index = precedence.indexOf(kind);
  return index === -1 ? precedence.length : index;
}

/**
 * Resolves a collection of decisions to the single winning decision
 * according to the given precedence order.
 *
 * If decisions is empty, returns a noop decision.
 * If multiple decisions share the same highest precedence, the first one
 * in the array wins (stable ordering).
 */
export function resolveDecisions(
  decisions: ReadonlyArray<Decision>,
  precedence: ReadonlyArray<DecisionKind> = DEFAULT_PRECEDENCE,
): Decision {
  if (decisions.length === 0) {
    return { kind: "noop" };
  }

  let winner: Decision = decisions[0] ?? { kind: "noop" };
  let winnerRank = rankOf(winner.kind, precedence);

  for (let i = 1; i < decisions.length; i++) {
    const candidate = decisions[i];
    if (candidate === undefined) {
      continue;
    }
    const candidateRank = rankOf(candidate.kind, precedence);
    if (candidateRank < winnerRank) {
      winner = candidate;
      winnerRank = candidateRank;
    }
  }

  return winner;
}
