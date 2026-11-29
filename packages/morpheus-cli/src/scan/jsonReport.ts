import type { FindingSeverity, SecurityScanResult, SkipReason } from "morpheus-ast-core";
import { sortFindings } from "./ordering.js";
import type { ScanRun } from "./runScan.js";
import type { RankedFunction } from "./topFunctions.js";

export const JSON_SCHEMA_VERSION = 1;

export interface JsonFinding {
  readonly findingId: string;
  readonly severity: FindingSeverity;
  readonly category: string;
  readonly functionId: string | null;
  readonly filePath: string;
  readonly line: number;
  readonly title: string;
  readonly description: string;
  readonly fixAvailable: boolean;
}

export interface JsonReport {
  readonly schemaVersion: number;
  readonly engine: { readonly name: string; readonly version: string };
  readonly summary: {
    readonly filesAnalyzed: number;
    readonly filesSkipped: number;
    readonly functions: number;
    readonly edges: number;
    readonly circularDeps: number;
    readonly bySeverity: Readonly<Record<FindingSeverity, number>>;
  };
  readonly skipped: readonly { readonly path: string; readonly reason: SkipReason }[];
  readonly findings: readonly JsonFinding[];
  readonly topFunctions: readonly Omit<RankedFunction, "line">[];
}

function toJsonFinding(finding: SecurityScanResult, fixAvailable: boolean): JsonFinding {
  return {
    findingId: finding.findingId,
    severity: finding.severity,
    category: finding.category,
    functionId: finding.functionId,
    filePath: finding.filePath,
    line: finding.range.startLine,
    title: finding.title,
    description: finding.description,
    fixAvailable,
  };
}

/**
 * Builds the report with a fixed key set and key order. Duration is
 * deliberately omitted so equal scans serialize to identical bytes.
 */
export function buildJsonReport(run: ScanRun): JsonReport {
  const counts = run.functionsBySeverityCounts;
  return {
    schemaVersion: JSON_SCHEMA_VERSION,
    engine: { name: run.engineName, version: run.engineVersion },
    summary: {
      filesAnalyzed: run.summary.loadedCount,
      filesSkipped: run.summary.skippedCount,
      functions: run.totals.functions,
      edges: run.totals.edges,
      circularDeps: run.totals.circularDeps,
      bySeverity: {
        CRITICAL: counts.CRITICAL,
        HIGH: counts.HIGH,
        MEDIUM: counts.MEDIUM,
        LOW: counts.LOW,
        INFO: counts.INFO,
      },
    },
    skipped: run.skipped.map((s) => ({ path: s.path, reason: s.reason })),
    findings: sortFindings(run.findings).map((f) =>
      toJsonFinding(f, run.fixAvailable.has(f.findingId))
    ),
    topFunctions: run.topFunctions.map((fn) => ({
      functionId: fn.functionId,
      name: fn.name,
      filePath: fn.filePath,
      blastRadiusScore: fn.blastRadiusScore,
    })),
  };
}

/** Serializes the report as the single JSON document written to stdout. */
export function renderJsonReport(run: ScanRun): string {
  return JSON.stringify(buildJsonReport(run), null, 2);
}
