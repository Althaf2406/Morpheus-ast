import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { buildJsonReport } from "../src/scan/jsonReport.js";
import { renderHumanReport } from "../src/scan/humanReport.js";
import { shortId } from "../src/scan/labels.js";
import { compareFindings } from "../src/scan/ordering.js";
import { REASONS, humanRows, makeRun, seedsArb, word } from "./reportRun.js";

describe("report content properties", () => {
  // Feature: morpheus-cli, Property 5: Every Skipped_File appears once, unmodified
  // **Validates: Requirements 4.4**
  it("Property 5: skipped files render one-to-one in human and JSON output", () => {
    const skippedArb = fc.array(
      fc.record({ path: word.map((w) => `dir/${w}.bin`), reason: fc.constantFrom(...REASONS) }),
      { maxLength: 12 });
    fc.assert(
      fc.property(skippedArb, (skipped) => {
        const run = makeRun([], skipped);
        expect(buildJsonReport(run).skipped).toEqual(skipped);
        const text = renderHumanReport(run, false).split("\n");
        const at = text.indexOf("Skipped files:");
        const rest = at < 0 ? [] : text.slice(at + 1);
        const end = rest.indexOf("");
        const rows = (end < 0 ? rest : rest.slice(0, end)).filter((l) => l !== "");
        expect(rows).toEqual(skipped.map((s) => `  ${s.path}  (${s.reason})`));
      }),
      { numRuns: 100 }
    );
  });
  // Feature: morpheus-cli, Property 9: Table and JSON findings share one total order
  // **Validates: Requirements 6.3, 7.5**
  it("Property 9: human rows and JSON findings follow compareFindings", () => {
    fc.assert(
      fc.property(seedsArb, (seeds) => {
        const run = makeRun(seeds);
        const expected = [...run.findings].sort(compareFindings).map((f) => f.findingId);
        expect(buildJsonReport(run).findings.map((f) => f.findingId)).toEqual(expected);
        expect(humanRows(renderHumanReport(run, false)).map((r) => r.split("  ")[0])).toEqual(expected.map(shortId));
      }),
      { numRuns: 100 }
    );
  });
  // Feature: morpheus-cli, Property 10: fix-available marker tracks plan presence
  // **Validates: Requirements 6.5, 7.2**
  it("Property 10: marker and fixAvailable flag match the plan set exactly", () => {
    fc.assert(
      fc.property(seedsArb, (seeds) => {
        const run = makeRun(seeds);
        const rows = humanRows(renderHumanReport(run, false));
        const sorted = [...run.findings].sort(compareFindings);
        expect(rows).toHaveLength(sorted.length);
        for (const [i, row] of rows.entries()) {
          expect(row.includes("[fix available]")).toBe(run.fixAvailable.has(sorted[i]?.findingId ?? ""));
        }
        for (const f of buildJsonReport(run).findings) {
          expect(f.fixAvailable).toBe(run.fixAvailable.has(f.findingId));
        }
      }),
      { numRuns: 100 }
    );
  });
});
