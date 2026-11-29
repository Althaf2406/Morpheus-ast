import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { EntityVisualState } from "../../entities/entityTransition.ts";
import { tallyModel } from "../tallyCounters.ts";

/**
 * **Feature: necro-visual-world, Property 2: Tally counters reflect the current finding/state snapshot**
 * **Validates: Requirements 5.3, 5.4**
 */
const stateArb: fc.Arbitrary<EntityVisualState> = fc.constantFrom("ALIVE", "DYING", "PURIFIED");
const findingsArb = fc.array(
  fc.record({ category: fc.constantFrom("a", "b", "c", "d", "e") }),
  { maxLength: 30 }
);
const statesArb = fc
  .uniqueArray(fc.string({ minLength: 1, maxLength: 8 }), { maxLength: 15 })
  .chain((ids) =>
    fc
      .array(stateArb, { minLength: ids.length, maxLength: ids.length })
      .map((vs) => new Map<string, EntityVisualState>(ids.map((id, i) => [id, vs[i]!])))
  );

const purifiedOf = (m: ReadonlyMap<string, EntityVisualState>): number =>
  [...m.values()].filter((v) => v === "PURIFIED").length;

describe("Property 2: tally counters", () => {
  it("reports per-category counts and the purified count", () => {
    fc.assert(
      fc.property(findingsArb, statesArb, (findings, states) => {
        const model = tallyModel(findings, states);
        const cats = new Set(findings.map((f) => f.category));
        expect(model.categories.length).toBe(cats.size);
        for (const { category, count } of model.categories) {
          expect(count).toBe(findings.filter((f) => f.category === category).length);
        }
        expect(model.purified).toBe(purifiedOf(states));
      }),
      { numRuns: 100 }
    );
  });

  it("reports the new purified count after the state map changes", () => {
    fc.assert(
      fc.property(findingsArb, statesArb, statesArb, (findings, before, after) => {
        expect(tallyModel(findings, before).purified).toBe(purifiedOf(before));
        expect(tallyModel(findings, after).purified).toBe(purifiedOf(after));
      }),
      { numRuns: 100 }
    );
  });
});
