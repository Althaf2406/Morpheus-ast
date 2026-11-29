import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { EntityVisualState } from "../../entities/entityTransition.ts";
import { isVictory } from "../victory.ts";

/**
 * **Feature: necro-visual-world, Property 19: Victory_Plaque is visible iff every Castable_Monster is purified**
 * **Validates: Requirements 12.1, 12.2**
 */
const stateArb: fc.Arbitrary<EntityVisualState> = fc.constantFrom("ALIVE", "DYING", "PURIFIED");
const idsArb = fc.uniqueArray(fc.string({ minLength: 1, maxLength: 8 }), {
  minLength: 1,
  maxLength: 12,
});

describe("Property 19: victory predicate", () => {
  it("is true iff the purified subset equals the full castable set", () => {
    fc.assert(
      fc.property(
        idsArb,
        fc.array(stateArb, { minLength: 12, maxLength: 12 }),
        fc.array(fc.string({ minLength: 1, maxLength: 8 }), { maxLength: 4 }),
        (ids, statePool, extraIds) => {
          const states = new Map<string, EntityVisualState>();
          ids.forEach((id, i) => states.set(id, statePool[i] ?? "ALIVE"));
          for (const extra of extraIds) {
            if (!ids.includes(extra)) states.set(extra, "PURIFIED");
          }
          const purified = ids.filter((id) => states.get(id) === "PURIFIED");
          const expected = purified.length === ids.length;
          expect(isVictory(new Set(ids), states)).toBe(expected);
        }
      ),
      { numRuns: 100 }
    );
  });

  it("is true when every castable id is purified", () => {
    fc.assert(
      fc.property(idsArb, (ids) => {
        const states = new Map<string, EntityVisualState>(ids.map((id) => [id, "PURIFIED"]));
        expect(isVictory(new Set(ids), states)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it("is false for an empty castable set regardless of states", () => {
    fc.assert(
      fc.property(fc.array(fc.tuple(fc.string(), stateArb)), (entries) => {
        expect(isVictory(new Set<string>(), new Map(entries))).toBe(false);
      }),
      { numRuns: 100 }
    );
  });

  it("is false after one purified castable monster is restored (undo)", () => {
    const states = new Map<string, EntityVisualState>([["a", "PURIFIED"], ["b", "PURIFIED"]]);
    expect(isVictory(new Set(["a", "b"]), states)).toBe(true);
    states.set("b", "ALIVE");
    expect(isVictory(new Set(["a", "b"]), states)).toBe(false);
  });
});
