/**
 * tests/pbt/loose-equality.pbt.test.ts
 *
 * Feature: new-remediation-rules, Property 1: Loose-equality count excludes null-operand comparisons
 *
 * **Validates: Requirements 1.1, 1.2, 1.3, 1.4**
 */
import * as fc from "fast-check";
import { engine } from "./helpers/scan-helpers.js";
import { RUNS } from "./helpers/new-rules-gen.js";
import { buildSource, comparisons, nestedLoose } from "./helpers/loose-equality-gen.js";
import type { FunctionNode } from "../../src/contracts.js";

async function analyse(source: string): Promise<{ fn: FunctionNode; titles: readonly string[]; texts: readonly string[] }> {
  const parsed = await engine.parseSourceFiles({
    filePaths: [],
    virtualFiles: [{ filePath: "a.ts", sourceText: source }],
    includeSourceText: true,
  });
  const graph = await engine.buildTopologyGraph(parsed.files);
  const fn = graph.functions.find((candidate) => candidate.name === "f");
  if (fn === undefined) throw new Error("function f not found");
  const findings = (await engine.runSecurityScan(parsed.files)).filter(
    (finding) => finding.category === "LOOSE_EQUALITY" && finding.range.startIndex === fn.range.startIndex
  );
  return {
    fn,
    titles: findings.map((finding) => finding.title),
    texts: findings.map((finding) => `${finding.title} ${finding.description}`),
  };
}

describe("Feature: new-remediation-rules, Property 1: Loose-equality count excludes null-operand comparisons", () => {
  it("reports exactly the number of non-null loose comparisons, and no finding when that is zero", async () => {
    await fc.assert(
      fc.asyncProperty(comparisons, nestedLoose, async (items, withNested) => {
        const expected = items.filter((c) => c.counted).length;
        const { fn, titles, texts } = await analyse(buildSource(items, withNested));

        expect(fn.looseEqualityCount).toBe(expected);
        if (expected === 0) {
          expect(titles).toEqual([]);
        } else {
          expect(titles).toHaveLength(1);
          expect(texts[0]).toContain(String(expected));
        }
      }),
      { numRuns: RUNS }
    );
  });
});

