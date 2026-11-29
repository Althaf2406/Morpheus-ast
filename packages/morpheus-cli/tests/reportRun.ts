import fc from "fast-check";
import type { FindingCategory, FindingSeverity, SecurityScanResult, SkipReason } from "morpheus-ast-core";
import type { ScanRun } from "../src/scan/runScan.js";

const SEVERITIES: readonly FindingSeverity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];
const CATEGORIES: readonly FindingCategory[] = ["VULNERABILITY", "CODE_SMELL", "INJECTION"];
export const REASONS: readonly SkipReason[] = ["unsupported type", "empty file", "limit exceeded", "test file"];
export const word = fc.stringMatching(/^[a-z0-9]{1,8}$/);

export interface Seed {
  sev: FindingSeverity;
  cat: FindingCategory;
  path: string;
  line: number;
  tag: string;
  fix: boolean;
}

export const seedArb: fc.Arbitrary<Seed> = fc.record({
  sev: fc.constantFrom(...SEVERITIES),
  cat: fc.constantFrom(...CATEGORIES),
  path: word.map((w) => `src/${w}.ts`),
  line: fc.integer({ min: 1, max: 50 }),
  tag: word,
  fix: fc.boolean(),
});

export const seedsArb = fc.array(seedArb, { maxLength: 15 });

export function toFinding(s: Seed, i: number, functionId: string | null = null): SecurityScanResult {
  return {
    findingId: `F${i}-${s.tag}`,
    severity: s.sev,
    category: s.cat,
    title: "t",
    description: "d",
    filePath: s.path,
    range: { filePath: s.path, startLine: s.line, startColumn: 0, endLine: s.line, endColumn: 1, startIndex: 0, endIndex: 1 },
    functionId,
    sourceScanner: "INTERNAL",
    cweId: null,
    cvssScore: null,
  };
}

export function makeRun(
  seeds: readonly Seed[],
  skipped: ScanRun["skipped"] = [],
  top: ScanRun["topFunctions"] = [],
  functionNames: ReadonlyMap<string, string> = new Map(),
): ScanRun {
  const findings = seeds.map((s, i) => toFinding(s, i));
  return {
    engineName: "morpheus-ast-core",
    engineVersion: "1.0.0",
    summary: { loadedCount: 1, totalBytes: 1, skippedCount: skipped.length },
    skipped,
    findings,
    fixAvailable: new Set(findings.filter((_, i) => seeds[i]?.fix === true).map((f) => f.findingId)),
    functionNames,
    functionsBySeverityCounts: { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, INFO: 0 },
    topFunctions: top,
    totals: { files: 1, functions: 0, edges: 0, circularDeps: 0 },
    durationMs: 0,
    graph: { modules: [], functions: [], edges: [], totalComplexity: 0, circularDepCount: 0, durationMs: 0 },
  };
}

export function humanRows(text: string): string[] {
  const lines = text.split("\n");
  const start = lines.indexOf("Findings:");
  return start < 0 ? [] : lines.slice(start + 1, lines.indexOf("", start));
}
