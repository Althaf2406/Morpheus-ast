import type { FindingSeverity, SecurityScanResult } from "morpheus-ast-core";

export type Threshold = "low" | "medium" | "high" | "critical";

const SEVERITY_RANK: Readonly<Record<FindingSeverity, number>> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
  INFO: 0,
};

const THRESHOLD_RANK: Readonly<Record<Threshold, number>> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

/** CRITICAL=4 above HIGH=3 above MEDIUM=2 above LOW=1 above INFO=0. */
export function severityRank(severity: FindingSeverity): number {
  return SEVERITY_RANK[severity];
}

/** critical=4, high=3, medium=2, low=1. */
export function thresholdRank(threshold: Threshold): number {
  return THRESHOLD_RANK[threshold];
}

/**
 * Exit code 1 if and only if a threshold is set and some finding is at or above it.
 * Never returns 2; usage and load errors are handled by the entry point.
 */
export function decideExitCode(
  findings: readonly SecurityScanResult[],
  failOn: Threshold | null
): { readonly exitCode: 0 | 1; readonly countAtOrAbove: number } {
  if (failOn === null) {
    return { exitCode: 0, countAtOrAbove: 0 };
  }
  const limit = thresholdRank(failOn);
  const countAtOrAbove = findings.filter((f) => severityRank(f.severity) >= limit).length;
  return { exitCode: countAtOrAbove > 0 ? 1 : 0, countAtOrAbove };
}
