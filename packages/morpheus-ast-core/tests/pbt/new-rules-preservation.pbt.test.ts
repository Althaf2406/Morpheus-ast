/**
 * tests/pbt/new-rules-preservation.pbt.test.ts
 *
 * Feature: new-remediation-rules, Property 13: Every new remediation satisfies the Preservation Property
 *
 * **Validates: Requirements 4.4, 5.3**
 */
import * as fc from "fast-check";
import { createEngine } from "../../src/index.js";
import { NEW_CATEGORIES, RUNS, sourceArb } from "./helpers/new-rules-gen.js";

const engine = createEngine();

describe("Feature: new-remediation-rules, Property 13: Every new remediation satisfies the Preservation Property", () => {
  it("restores the original source byte-for-byte after rollback", async () => {
    let planned = 0;
    await fc.assert(
      fc.asyncProperty(sourceArb, fc.boolean(), async (source, errorCause) => {
        const parsed = await engine.parseSourceFiles({
          filePaths: [],
          virtualFiles: [{ filePath: "a.ts", sourceText: source }],
          includeSourceText: true,
        });
        const findings = (await engine.runSecurityScan(parsed.files)).filter((f) =>
          NEW_CATEGORIES.includes(f.category)
        );
        for (const finding of findings) {
          const plan = engine.planRemediation(finding, source, { errorCause });
          if (plan === null) continue;
          planned += 1;
          const { mutatedSource, rollbackRecord } = engine.applyMutationToText(source, plan.splices);
          const restored = engine.rollbackMutationText(mutatedSource, rollbackRecord);
          expect(restored).toBe(source);
        }
      }),
      { numRuns: RUNS }
    );
    expect(planned).toBeGreaterThan(0);
  });
});
