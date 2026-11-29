/**
 * tests/pbt/new-rules-common.pbt.test.ts
 *
 * Feature: new-remediation-rules, Property 10: Same source analyzed twice yields identical ordered Finding IDs
 *
 * **Validates: Requirements 4.2**
 */
import * as fc from "fast-check";
import { createEngine } from "../../src/index.js";
import { NEW_CATEGORIES, RUNS, sourceArb } from "./helpers/new-rules-gen.js";
const engine = createEngine();
async function findingIds(source: string): Promise<{ all: string[]; added: string[] }> {
  const parsed = await engine.parseSourceFiles({
    filePaths: [],
    virtualFiles: [{ filePath: "a.ts", sourceText: source }],
    includeSourceText: true,
  });
  const findings = await engine.runSecurityScan(parsed.files);
  return {
    all: findings.map((f) => f.findingId),
    added: findings.filter((f) => NEW_CATEGORIES.includes(f.category)).map((f) => f.findingId),
  };
}
describe("Feature: new-remediation-rules, Property 10: Same source analyzed twice yields identical ordered Finding IDs", () => {
  it("returns identical ordered Finding IDs on repeated analysis of the same source", async () => {
    await fc.assert(
      fc.asyncProperty(sourceArb, async (source) => {
        const first = await findingIds(source);
        const second = await findingIds(source);
        expect(second.all).toEqual(first.all);
        expect(second.added).toEqual(first.added);
        expect(new Set(first.all).size).toBe(first.all.length);
      }),
      { numRuns: RUNS }
    );
  });
});

/**
 * Feature: new-remediation-rules, Property 11: Remediation planning is deterministic
 *
 * **Validates: Requirements 4.3**
 */
describe("Feature: new-remediation-rules, Property 11: Remediation planning is deterministic", () => {
  it("returns structurally identical MutationRequests on repeated planning calls", async () => {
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
          const first = engine.planRemediation(finding, source, { errorCause });
          const second = engine.planRemediation(finding, source, { errorCause });
          const third = engine.planRemediation(finding, source, { errorCause });
          expect(second).toEqual(first);
          expect(third).toEqual(first);
        }
      }),
      { numRuns: RUNS }
    );
  });
});

/**
 * Feature: new-remediation-rules, Property 12: Every new remediation satisfies the Fix Property
 *
 * **Validates: Requirements 4.4, 5.2**
 */
describe("Feature: new-remediation-rules, Property 12: Every new remediation satisfies the Fix Property", () => {
  it("re-parses the remediated source with zero syntax errors", async () => {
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
          const { mutatedSource } = engine.applyMutationToText(source, plan.splices);
          const reparsed = await engine.parseSourceFiles({
            filePaths: [],
            virtualFiles: [{ filePath: "a.ts", sourceText: mutatedSource }],
            includeSourceText: true,
          });
          expect(reparsed.files.every((file) => !file.hasErrors)).toBe(true);
        }
      }),
      { numRuns: RUNS }
    );
    expect(planned).toBeGreaterThan(0);
  });
});
