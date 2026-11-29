/**
 * tests/pbt/loose-equality-remediation.pbt.test.ts
 *
 * Feature: new-remediation-rules, Properties 2 and 3: Loose-equality remediation
 *
 * **Validates: Requirements 1.5, 1.6, 1.7, 5.4**
 */
import * as fc from "fast-check";
import { RUNS } from "./helpers/new-rules-gen.js";
import {
  buildSource,
  comparisons,
  countedComparison,
  nestedLoose,
  nullComparison,
  planFor,
  strictify,
} from "./helpers/loose-equality-gen.js";

describe("Feature: new-remediation-rules, Property 2: Loose-equality remediation produces one splice per counted operator", () => {
  it("emits exactly one operator-only splice per counted comparison and changes nothing else", async () => {
    await fc.assert(
      fc.asyncProperty(comparisons, nestedLoose, async (items, withNested) => {
        const source = buildSource(items, withNested);
        const expectedCount = items.filter((c) => c.counted).length;
        const request = await planFor(source);

        if (expectedCount === 0) {
          expect(request).toBeNull();
          return;
        }
        expect(request).not.toBeNull();
        const splices = [...request!.splices].sort((a, b) => b.startIndex - a.startIndex);
        expect(splices).toHaveLength(expectedCount);

        let mutated = source;
        for (const s of splices) {
          const original = source.slice(s.startIndex, s.endIndex);
          expect(["==", "!="]).toContain(original);
          expect(s.replacement).toBe(original === "==" ? "===" : "!==");
          mutated = mutated.slice(0, s.startIndex) + s.replacement + mutated.slice(s.endIndex);
        }
        expect(mutated).toBe(buildSource(items.map(strictify), withNested));
      }),
      { numRuns: RUNS }
    );
  });
});

describe("Feature: new-remediation-rules, Property 3: Loose-equality remediation never touches null comparisons", () => {
  it("leaves every null-operand comparison byte-identical in the mutated source", async () => {
    await fc.assert(
      fc.asyncProperty(
        countedComparison,
        nullComparison,
        comparisons,
        nestedLoose,
        async (counted, nulled, rest, withNested) => {
          // Guarantee both kinds are present, then add arbitrary extras.
          const items = [counted, nulled, ...rest];
          const source = buildSource(items, withNested);
          const request = await planFor(source);
          expect(request).not.toBeNull();

          let mutated = source;
          for (const s of [...request!.splices].sort((a, b) => b.startIndex - a.startIndex)) {
            mutated = mutated.slice(0, s.startIndex) + s.replacement + mutated.slice(s.endIndex);
          }

          const nullTexts = items.filter((c) => !c.counted && /null/.test(c.text) && !/'null'/.test(c.text));
          for (const c of nullTexts) {
            if (/===|!==/.test(c.text)) continue;
            expect(mutated).toContain(`if (${c.text}) {`);
          }
          // No splice range may overlap a null-operand comparison in the original source.
          for (const s of request!.splices) {
            const original = source.slice(s.startIndex, s.endIndex);
            expect(["==", "!="]).toContain(original);
            const lineStart = source.lastIndexOf("\n", s.startIndex) + 1;
            const lineEnd = source.indexOf("\n", s.startIndex);
            const line = source.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
            expect(line).not.toMatch(/(?:[=!]=\s*\(*null\b)|(?:\bnull\)*\s*[=!]=)(?!=)/);
          }
        }
      ),
      { numRuns: RUNS }
    );
  });
});
