/**
 * tests/pbt/new-rules-removal.pbt.test.ts
 *
 * Feature: new-rules, Property 14: Every new remediation removes its own Finding on re-analysis
 *
 * **Validates: Requirements 5.1**
 */
import * as fc from "fast-check";
import { createEngine } from "../../src/index.js";
import type { SecurityScanResult } from "../../src/contracts.js";
import { NEW_CATEGORIES, RUNS, sourceArb } from "./helpers/new-rules-gen.js";

const engine = createEngine();

async function scanNew(source: string): Promise<readonly SecurityScanResult[]> {
  const parsed = await engine.parseSourceFiles({
    filePaths: [],
    virtualFiles: [{ filePath: "a.ts", sourceText: source }],
    includeSourceText: true,
  });
  return (await engine.runSecurityScan(parsed.files)).filter((f) => NEW_CATEGORIES.includes(f.category));
}

const countOf = (list: readonly SecurityScanResult[], f: SecurityScanResult): number =>
  list.filter((x) => x.category === f.category && x.functionId === f.functionId).length;

describe("Feature: new-rules, Property 14: Every new remediation removes its own Finding on re-analysis", () => {
  it("reports one fewer finding of that category in that function after applying the plan", async () => {
    let planned = 0;
    await fc.assert(
      fc.asyncProperty(sourceArb, fc.boolean(), async (source, errorCause) => {
        const before = await scanNew(source);
        for (const finding of before) {
          const plan = engine.planRemediation(finding, source, { errorCause });
          if (plan === null) continue;
          planned += 1;
          const { mutatedSource } = engine.applyMutationToText(source, plan.splices);
          const after = await scanNew(mutatedSource);
          expect(countOf(after, finding)).toBeLessThan(countOf(before, finding));
        }
      }),
      { numRuns: RUNS }
    );
    expect(planned).toBeGreaterThan(0);
  });
});
