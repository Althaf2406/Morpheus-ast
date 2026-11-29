/**
 * tests/pbt/mutation.roundtrip.pbt.test.ts
 *
 * Property 9: Mutation and rollback round-trip is byte-identical.
 *
 * Through the public SurgicalMutator API:
 *   - rollbackString(applyToString(source, splices).mutated, record) === source
 *   - the mutated output re-parses with zero syntax errors.
 *
 * **Validates: Requirements 4.4**
 */
import * as fc from "fast-check";
import * as ts from "typescript";
import { SurgicalMutator } from "../../src/mutator/index.js";
import type { SpliceRange } from "../../src/contracts.js";

interface Sample {
  readonly source: string;
  readonly literalRanges: ReadonlyArray<readonly [number, number]>;
}

/** Valid TS source with numeric literals whose offsets are recorded at build time. */
const sampleArb: fc.Arbitrary<Sample> = fc
  .array(fc.integer({ min: 1, max: 999 }), { minLength: 1, maxLength: 10 })
  .map((nums) => {
    let source = "";
    const literalRanges: Array<readonly [number, number]> = [];
    nums.forEach((n, i) => {
      source += `// héllo ${i} \u{1F480}\nexport const v${i}: number = `;
      const start = source.length;
      source += String(n);
      literalRanges.push([start, source.length]);
      source += `;\r\n`;
    });
    return { source, literalRanges };
  });

const syntaxErrors = (text: string): number => {
  const sf = ts.createSourceFile("t.ts", text, ts.ScriptTarget.ES2022, true);
  const diags = (sf as unknown as { parseDiagnostics: readonly unknown[] }).parseDiagnostics;
  return diags.length;
};

describe("mutation and rollback round trip (Property 9)", () => {
  const mutator = new SurgicalMutator();

  it("apply then rollback restores source byte-for-byte and mutated output parses cleanly", () => {
    fc.assert(
      fc.property(
        sampleArb,
        fc.array(fc.integer({ min: 0, max: 99999 }), { minLength: 10, maxLength: 10 }),
        fc.infiniteStream(fc.boolean()),
        (sample, replacements, picks) => {
          const it = picks[Symbol.iterator]();
          const splices: SpliceRange[] = [];
          sample.literalRanges.forEach(([startIndex, endIndex], i) => {
            if (it.next().value === true) {
              splices.push({
                filePath: "t.ts",
                startIndex,
                endIndex,
                replacement: String(replacements[i] ?? 0),
                description: `literal ${i}`,
              });
            }
          });
          if (splices.length === 0) return;

          expect(syntaxErrors(sample.source)).toBe(0);
          const { mutated, rollbackRecord } = mutator.applyToString(sample.source, splices);
          expect(syntaxErrors(mutated)).toBe(0);
          expect(mutator.rollbackString(mutated, rollbackRecord)).toBe(sample.source);
        }
      ),
      { numRuns: 150 }
    );
  });
});
