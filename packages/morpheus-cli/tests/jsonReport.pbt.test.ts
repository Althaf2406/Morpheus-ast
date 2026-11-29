import { describe, it, expect } from "vitest";
import fc from "fast-check";
import type { FindingCategory, FindingSeverity, SkipReason } from "morpheus-ast-core";
import { renderJsonReport } from "../src/scan/jsonReport.js";
import type { ScanRun } from "../src/scan/runScan.js";

// Feature: morpheus-cli, Property 12: JSON output is exactly one document with a fixed key set and order
// Feature: morpheus-cli, Property 13: JSON output is deterministic for a fixed scan result
// **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.6, 14.5**

const severities: readonly FindingSeverity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];
const categories: readonly FindingCategory[] = ["VULNERABILITY", "INJECTION", "CODE_SMELL"];
const reasons: readonly SkipReason[] = ["test file", "limit exceeded", "ignored folder"];

const findingArb = fc.record({
  findingId: fc.string({ minLength: 1, maxLength: 12 }),
  severity: fc.constantFrom(...severities),
  category: fc.constantFrom(...categories),
  title: fc.string({ maxLength: 20 }),
  description: fc.string({ maxLength: 30 }),
  filePath: fc.string({ minLength: 1, maxLength: 12 }),
  line: fc.integer({ min: 1, max: 500 }),
  functionId: fc.option(fc.string({ minLength: 1, maxLength: 8 }), { nil: null }),
});

const fnArb = fc.record({
  functionId: fc.string({ minLength: 1, maxLength: 8 }),
  name: fc.string({ minLength: 1, maxLength: 8 }),
  filePath: fc.string({ minLength: 1, maxLength: 12 }),
  line: fc.integer({ min: 1, max: 500 }),
  blastRadiusScore: fc.integer({ min: 0, max: 100 }),
});

const runArb: fc.Arbitrary<ScanRun> = fc
  .record({
    findings: fc.array(findingArb, { maxLength: 8 }),
    skipped: fc.array(
      fc.record({ path: fc.string({ minLength: 1, maxLength: 10 }), reason: fc.constantFrom(...reasons) }),
      { maxLength: 5 }
    ),
    topFunctions: fc.array(fnArb, { maxLength: 5 }),
    n: fc.nat(1000),
    durationMs: fc.nat(100000),
  })
  .map(({ findings, skipped, topFunctions, n, durationMs }) => ({
    engineName: "morpheus-ast-core",
    engineVersion: "1.0.0",
    summary: { loadedCount: n, totalBytes: n * 10, skippedCount: skipped.length },
    skipped,
    findings: findings.map((f) => ({
      findingId: f.findingId,
      severity: f.severity,
      category: f.category,
      title: f.title,
      description: f.description,
      filePath: f.filePath,
      range: {
        filePath: f.filePath,
        startLine: f.line,
        startColumn: 0,
        endLine: f.line,
        endColumn: 1,
        startIndex: 0,
        endIndex: 1,
      },
      functionId: f.functionId,
      sourceScanner: "INTERNAL" as const,
      cweId: null,
      cvssScore: null,
    })),
    fixAvailable: new Set(findings.filter((_, i) => i % 2 === 0).map((f) => f.findingId)),
    functionNames: new Map<string, string>(),
    functionsBySeverityCounts: { CRITICAL: 1, HIGH: 2, MEDIUM: 3, LOW: 4, INFO: 5 },
    topFunctions,
    totals: { files: n, functions: n + 1, edges: n + 2, circularDeps: 0 },
    durationMs,
    graph: { modules: [], functions: [], edges: [], totalComplexity: 0, circularDepCount: 0, durationMs: 0 },
  }));

const TOP_KEYS = ["schemaVersion", "engine", "summary", "skipped", "findings", "topFunctions"];
const SUMMARY_KEYS = ["filesAnalyzed", "filesSkipped", "functions", "edges", "circularDeps", "bySeverity"];
const FINDING_KEYS = [
  "findingId", "severity", "category", "functionId", "filePath", "line", "title", "description", "fixAvailable",
];

describe("Property 12: JSON output shape", () => {
  it("is one JSON document with fixed key set and order", () => {
    fc.assert(
      fc.property(runArb, (run) => {
        const doc = JSON.parse(renderJsonReport(run)) as Record<string, unknown>;
        expect(Object.keys(doc)).toEqual(TOP_KEYS);
        expect(Number.isInteger(doc.schemaVersion)).toBe(true);
        expect(Object.keys(doc.engine as object)).toEqual(["name", "version"]);
        const summary = doc.summary as { bySeverity: object };
        expect(Object.keys(summary)).toEqual(SUMMARY_KEYS);
        expect(Object.keys(summary.bySeverity)).toEqual(severities);
        for (const f of doc.findings as object[]) expect(Object.keys(f)).toEqual(FINDING_KEYS);
        for (const s of doc.skipped as object[]) expect(Object.keys(s)).toEqual(["path", "reason"]);
      }),
      { numRuns: 100 }
    );
  });

  it("starts and ends as a bare JSON value with no extra text", () => {
    fc.assert(
      fc.property(runArb, (run) => {
        const text = renderJsonReport(run);
        expect(text.startsWith("{")).toBe(true);
        expect(text.endsWith("}")).toBe(true);
      }),
      { numRuns: 50 }
    );
  });
});

describe("Property 13: JSON output is deterministic", () => {
  it("serializes identically twice and omits duration", () => {
    fc.assert(
      fc.property(runArb, (run) => {
        const first = renderJsonReport(run);
        expect(renderJsonReport(run)).toBe(first);
        expect(first).not.toContain("durationMs");
        expect(renderJsonReport({ ...run, durationMs: run.durationMs + 1 })).toBe(first);
      }),
      { numRuns: 100 }
    );
  });
});
