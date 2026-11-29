import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { buildJsonReport } from "../src/scan/jsonReport.js";
import { renderHumanReport } from "../src/scan/humanReport.js";
import { topFunctions } from "../src/scan/topFunctions.js";
import type { RankedFunction } from "../src/scan/topFunctions.js";
import { shortId } from "../src/scan/labels.js";
import { humanRows, makeRun, seedsArb } from "./reportRun.js";

describe("report ranking and id properties", () => {
  // Feature: morpheus-cli, Property 11: Top functions are the highest min(5, n)
  // **Validates: Requirements 6.6, 6.7**
  it("Property 11: topFunctions returns the highest-scoring min(5, n), descending", () => {
    const fnArb = fc.array(fc.integer({ min: 0, max: 100 }), { maxLength: 20 }).map((scores): RankedFunction[] =>
      scores.map((s, i) => ({ functionId: `fn${i}`, name: `n${i}`, filePath: "a.ts", line: 1, blastRadiusScore: s })));
    fc.assert(
      fc.property(fnArb, (fns) => {
        const top = topFunctions(fns);
        expect(top).toHaveLength(Math.min(5, fns.length));
        const scores = top.map((t) => t.blastRadiusScore);
        expect(scores).toEqual([...scores].sort((a, b) => b - a));
        const chosen = new Set(top.map((t) => t.functionId));
        const minChosen = Math.min(...scores);
        for (const f of fns) {
          if (!chosen.has(f.functionId)) expect(f.blastRadiusScore).toBeLessThanOrEqual(minChosen);
        }
      }),
      { numRuns: 100 }
    );
  });
  // Feature: morpheus-cli, Property 16: finding id is the Core's id, unmodified
  // **Validates: Requirements 9.1**
  it("Property 16: human and JSON ids equal the Core's findingId", () => {
    fc.assert(
      fc.property(seedsArb, (seeds) => {
        const run = makeRun(seeds);
        const coreIds = run.findings.map((f) => f.findingId).sort();
        const coreShort = run.findings.map((f) => shortId(f.findingId)).sort();
        const jsonIds = buildJsonReport(run).findings.map((f) => f.findingId).sort();
        const humanIds = humanRows(renderHumanReport(run, false)).map((r) => r.split("  ")[0]).sort();
        expect(jsonIds).toEqual(coreIds);
        expect(humanIds).toEqual(coreShort);
      }),
      { numRuns: 100 }
    );
  });
});
