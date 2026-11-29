/**
 * Feature: first-impression-resilience, Property 4: Finding_List reflects the engine findings exactly
 * **Validates: Requirements 3.4, 3.5, 3.6**
 */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { FindingSeverity, SecurityScanResult } from "../../../../../../packages/morpheus-ast-core/src/contracts.js";
import { NO_FINDINGS_TEXT, renderFindingRow, renderFindingRows } from "../findingRows.ts";

const severities: readonly FindingSeverity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];

const findingArb: fc.Arbitrary<SecurityScanResult> = fc.record({
  findingId: fc.uuid(),
  severity: fc.constantFrom(...severities),
  category: fc.constant("VULNERABILITY" as const),
  title: fc.string({ minLength: 1 }),
  description: fc.string(),
  filePath: fc.string(),
  range: fc.record({
    filePath: fc.string({ minLength: 1 }),
    startLine: fc.nat(10_000),
    startColumn: fc.nat(500),
    endLine: fc.nat(10_000),
    endColumn: fc.nat(500),
    startIndex: fc.nat(),
    endIndex: fc.nat(),
  }),
  functionId: fc.constant(null),
  sourceScanner: fc.constant("INTERNAL" as const),
  cweId: fc.constant(null),
  cvssScore: fc.constant(null),
});

function oneFinding(): SecurityScanResult {
  const [first] = fc.sample(findingArb, 1);
  if (first === undefined) throw new Error("no sample");
  return first;
}

describe("findingRows", () => {
  it("Property 4: one row per finding with matching fields, in order", () => {
    fc.assert(
      fc.property(fc.array(findingArb, { maxLength: 30 }), (findings) => {
        const rows = renderFindingRows(findings);
        expect(rows).toHaveLength(findings.length);
        findings.forEach((f, i) => {
          expect(rows[i]).toEqual({
            key: f.findingId,
            severity: f.severity,
            rule: f.title,
            file: f.range.filePath,
            line: f.range.startLine,
          });
        });
      }),
      { numRuns: 100 },
    );
  });

  it("maps a single finding to its row", () => {
    const f = oneFinding();
    expect(renderFindingRow(f).rule).toBe(f.title);
  });

  it("uses the literal 'No findings' text", () => {
    expect(NO_FINDINGS_TEXT).toBe("No findings");
    expect(renderFindingRows([])).toEqual([]);
  });
});
