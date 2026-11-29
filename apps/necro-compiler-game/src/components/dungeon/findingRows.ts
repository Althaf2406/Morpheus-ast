import type { FindingSeverity, SecurityScanResult } from "../../../../../packages/morpheus-ast-core/src/contracts.js";

/** One display row of the Fallback_View Finding_List. */
export interface FindingRow {
  readonly key: string;
  readonly severity: FindingSeverity;
  readonly rule: string;
  readonly file: string;
  readonly line: number;
}

export const NO_FINDINGS_TEXT = "No findings";

/** Maps one engine finding to its display row; no data beyond the finding is used. */
export function renderFindingRow(finding: SecurityScanResult): FindingRow {
  return {
    key: finding.findingId,
    severity: finding.severity,
    rule: finding.title,
    file: finding.range.filePath,
    line: finding.range.startLine,
  };
}

/** One row per finding, in input order. */
export function renderFindingRows(findings: readonly SecurityScanResult[]): readonly FindingRow[] {
  return findings.map(renderFindingRow);
}
/** Severities from most to least serious: the display order of the groups. */
export const SEVERITY_ORDER: readonly FindingSeverity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];
export interface FindingGroup {
  readonly severity: FindingSeverity;
  readonly rows: readonly FindingRow[];
}
/** Non-empty severity groups in SEVERITY_ORDER; rows keep their input order. */
export function groupBySeverity(rows: readonly FindingRow[]): readonly FindingGroup[] {
  return SEVERITY_ORDER
    .map((severity) => ({ severity, rows: rows.filter((row) => row.severity === severity) }))
    .filter((group) => group.rows.length > 0);
}
