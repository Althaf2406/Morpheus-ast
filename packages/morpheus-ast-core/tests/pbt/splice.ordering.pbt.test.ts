/**
 * tests/pbt/splice.ordering.pbt.test.ts
 *
 * Property 8: Splice application preserves ordering, conflict detection,
 * and rollback record creation.
 *
 * **Validates: Requirements 4.3**
 */
import * as fc from "fast-check";
import { SurgicalMutator, SpliceConflictError } from "../../src/mutator/index.js";
import type { SpliceRange } from "../../src/contracts.js";

const FILE = "mem.ts";
const mutator = new SurgicalMutator();

const mk = (startIndex: number, endIndex: number, replacement: string): SpliceRange => ({
  filePath: FILE,
  startIndex,
  endIndex,
  replacement,
  description: `splice-${startIndex}-${endIndex}`,
});

const sourceArb = fc.string({ minLength: 4, maxLength: 80 }).map((s) => s.replace(/[\ud800-\udfff]/g, "x"));
const replArb = fc.string({ maxLength: 12 }).map((s) => s.replace(/[\ud800-\udfff]/g, "y"));

/** A source plus a batch of pairwise non-overlapping splices, in ascending order. */
const batchArb = sourceArb.chain((source) =>
  fc
    .tuple(
      fc.uniqueArray(fc.integer({ min: 0, max: source.length }), { minLength: 2, maxLength: 12 }),
      fc.array(replArb, { minLength: 6, maxLength: 6 })
    )
    .chain(([cuts, repls]) => {
      const sorted = [...cuts].sort((a, b) => a - b);
      const n = Math.floor(sorted.length / 2);
      const splices: SpliceRange[] = [];
      for (let i = 0; i < n; i++) {
        splices.push(mk(sorted[2 * i]!, sorted[2 * i + 1]!, repls[i % repls.length]!));
      }
      return fc.constant({ source, splices });
    })
);

/** Reference: build the output by walking ascending ranges. */
function expected(source: string, ascending: readonly SpliceRange[]): string {
  const parts: string[] = [];
  let cursor = 0;
  for (const s of ascending) {
    parts.push(source.slice(cursor, s.startIndex), s.replacement);
    cursor = s.endIndex;
  }
  parts.push(source.slice(cursor));
  return parts.join("");
}

describe("Property 8: splice ordering, conflict detection, rollback record", () => {
  it("result is independent of input order and matches the offset-true reference", () => {
    fc.assert(
      fc.property(batchArb, fc.infiniteStream(fc.nat()), ({ source, splices }, rnd) => {
        const shuffled = splices
          .map((s) => ({ s, k: rnd.next().value as number }))
          .sort((a, b) => a.k - b.k)
          .map((x) => x.s);
        const { mutated } = mutator.applyToString(source, shuffled);
        expect(mutated).toBe(expected(source, splices));
        expect(mutator.applyToString(source, [...splices].reverse()).mutated).toBe(mutated);
      }),
      { numRuns: 150 }
    );
  });

  it("creates a rollback record with one descending segment per splice that restores the source", () => {
    fc.assert(
      fc.property(batchArb, ({ source, splices }) => {
        const { mutated, rollbackRecord } = mutator.applyToString(source, splices);
        const segs = rollbackRecord.originalSegments;
        expect(segs).toHaveLength(splices.length);
        for (let i = 0; i + 1 < segs.length; i++) {
          expect(segs[i]!.startIndex).toBeGreaterThanOrEqual(segs[i + 1]!.startIndex);
        }
        const byStart = new Map(splices.map((s) => [s.startIndex + ":" + s.endIndex, s]));
        for (const seg of segs) {
          const s = [...byStart.values()].find(
            (x) => x.startIndex === seg.startIndex && source.slice(x.startIndex, x.endIndex) === seg.originalText
          );
          expect(s).toBeDefined();
          expect(seg.replacementLength).toBe(s!.replacement.length);
        }
        expect(mutator.rollbackString(mutated, rollbackRecord)).toBe(source);
      }),
      { numRuns: 150 }
    );
  });

  it("throws SpliceConflictError for any overlapping pair, in any order, and does not alter inputs", () => {
    const overlapArb = sourceArb.chain((source) =>
      fc
        .tuple(
          fc.integer({ min: 0, max: source.length - 2 }),
          fc.integer({ min: 1, max: source.length }),
          fc.integer({ min: 1, max: source.length }),
          fc.boolean()
        )
        .map(([a, lenA, lenB, flip]) => {
          const aEnd = Math.min(source.length, a + Math.max(2, lenA));
          // second range starts strictly inside the first range
          const bStart = a + Math.floor((aEnd - a) / 2);
          const bEnd = Math.min(source.length, Math.max(bStart + 1, bStart + lenB));
          const pair = [mk(a, aEnd, "A"), mk(bStart, bEnd, "B")];
          return { source, pair: flip ? pair.reverse() : pair };
        })
        .filter(({ pair }) => pair[0]!.startIndex < pair[0]!.endIndex || pair[1]!.startIndex < pair[1]!.endIndex)
    );
    fc.assert(
      fc.property(overlapArb, ({ source, pair }) => {
        const snapshot = JSON.stringify(pair);
        expect(() => mutator.applyToString(source, pair)).toThrow(SpliceConflictError);
        expect(() => mutator.applyToString(source, [...pair].reverse())).toThrow(SpliceConflictError);
        expect(JSON.stringify(pair)).toBe(snapshot);
      }),
      { numRuns: 150 }
    );
  });

  it("accepts adjacent (touching) ranges without conflict", () => {
    const { mutated } = mutator.applyToString("abcdef", [mk(0, 3, "X"), mk(3, 6, "Y")]);
    expect(mutated).toBe("XY");
  });
});
