/**
 * mutator/bugfixNarrative.ts
 *
 * Text builders for the behavior sections of a bugfix spec.
 *
 * Governance (.kiro/steering/00-skeleton-isolation.md):
 *   - Zero domain-specific vocabulary
 *   - Zero `any` types
 *   - Zero UI framework imports
 */

import type { FaultInjectionResult } from "../contracts.js";

export function describeCurrentBehavior(
  r: FaultInjectionResult,
  fnName: string,
  blastPct: string,
  affectedCount: number
): string {
  const cascade = r.cascadePath
    .slice(0, 5)
    .map((s) => `\`${s.functionId}\` (${s.reason}, depth ${s.depth})`)
    .join(", ");
  const moreCascade = r.cascadePath.length > 5 ? `, … and ${r.cascadePath.length - 5} more` : "";

  switch (r.faultType) {
    case "UNCAUGHT_EXCEPTION":
      return (
        `The function \`${fnName}\` does not handle exceptions thrown by its call sites. ` +
        `When an exception propagates, it cascades through ${affectedCount} downstream nodes ` +
        `(${blastPct}% of the graph) with no recovery path. ` +
        (cascade.length > 0 ? `Cascade steps: ${cascade}${moreCascade}.` : "")
      );

    case "NETWORK_FAILURE":
      return (
        `The function \`${fnName}\` has no fallback or retry logic for network call failures. ` +
        `A network fault propagates through ${affectedCount} dependent nodes (${blastPct}% blast radius). ` +
        (cascade.length > 0 ? `Cascade: ${cascade}${moreCascade}.` : "")
      );

    case "LATENCY":
      return (
        `The function \`${fnName}\` has no timeout guard. Under elevated latency, ` +
        `all ${affectedCount} downstream callers (${blastPct}% blast radius) are blocked indefinitely. ` +
        `Betweenness centrality: ${r.centralityScore.toFixed(4)}.`
      );

    case "EXTREME_PAYLOAD":
      return (
        `The function \`${fnName}\` does not validate input payload size. ` +
        `An oversized payload can be passed through ${affectedCount} downstream nodes ` +
        `(${blastPct}% blast radius), including potential prototype-pollution sinks. ` +
        (r.taintPaths.length > 0
          ? `${r.taintPaths.length} taint paths detected.`
          : "")
      );
  }
}

export function describeExpectedBehavior(
  r: FaultInjectionResult,
  fnName: string
): string {
  switch (r.faultType) {
    case "UNCAUGHT_EXCEPTION":
      return (
        `\`${fnName}\` wraps its volatile call sites in a try/catch block ` +
        `and either recovers gracefully or re-throws a typed error. ` +
        `Downstream callers receive a defined error type rather than an unhandled rejection.`
      );

    case "NETWORK_FAILURE":
      return (
        `\`${fnName}\` implements a retry strategy (e.g., exponential backoff) ` +
        `or a defined fallback return value when the network call fails. ` +
        `Callers receive a resolved promise in all reachable fault scenarios.`
      );

    case "LATENCY":
      return (
        `\`${fnName}\` wraps async network calls with an \`AbortController\` timeout. ` +
        `When the deadline is exceeded, it throws a \`TimeoutError\` rather than hanging, ` +
        `allowing callers to implement bounded-wait logic.`
      );

    case "EXTREME_PAYLOAD":
      return (
        `\`${fnName}\` validates input payload size at the entry point and throws ` +
        `a \`PayloadTooLargeError\` before passing data downstream. ` +
        `Object-merge operations downstream are guarded against prototype-pollution ` +
        `via allowlist-based property copying.`
      );
  }
}

export function describeUnchangedBehavior(
  r: FaultInjectionResult,
  complexity: number,
  fnName: string
): string {
  return (
    `All existing functionality of \`${fnName}\` on the **happy path** remains unchanged. ` +
    `The function's Cyclomatic Complexity (${complexity}) does not increase by more than 2 units ` +
    `as a result of adding the guard. ` +
    `All callers not in the blast-radius set (${(100 - r.blastRadiusScore * 100).toFixed(1)}% of the graph) ` +
    `are unaffected by the patch. ` +
    `Return types and public API surface of \`${fnName}\` are preserved. ` +
    `No imports are added or removed outside the splice range.`
  );
}
