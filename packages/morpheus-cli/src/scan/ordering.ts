import type { SecurityScanResult } from "morpheus-ast-core";
import { severityRank } from "./gating.js";

function compareText(a: string, b: string): number {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

/**
 * Total order shared by the human table and the JSON findings array:
 * severity descending (CRITICAL first), then file path ascending,
 * then start line ascending.
 */
export function compareFindings(a: SecurityScanResult, b: SecurityScanResult): number {
  const bySeverity = severityRank(b.severity) - severityRank(a.severity);
  if (bySeverity !== 0) return bySeverity;
  const byPath = compareText(a.filePath, b.filePath);
  if (byPath !== 0) return byPath;
  return a.range.startLine - b.range.startLine;
}

/** Returns a new array sorted with `compareFindings`; the input is not modified. */
export function sortFindings(
  findings: readonly SecurityScanResult[]
): readonly SecurityScanResult[] {
  return [...findings].sort(compareFindings);
}
