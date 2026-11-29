import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { phaseState, type AnimationPhase } from "../phaseReducer";

// --- Generators ---

const phaseArb: fc.Arbitrary<AnimationPhase> = fc.constantFrom<AnimationPhase>(
  "idle",
  "fault",
  "patch",
  "rollback",
);

const elapsedArb = fc.oneof(
  fc.double({ min: -5000, max: 5000, noNaN: true }),
  fc.constantFrom(0, -0, 1800, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY),
);

const orderArb = fc.array(fc.string({ maxLength: 8 }), { maxLength: 30 });

// --- Property 12 ---

describe("Phase_Reducer purity", () => {
  /**
   * Feature: infrashield-visual-world, Property 12: Phase_Reducer is a pure, deterministic function
   * **Validates: Requirements 9.8**
   */
  it("returns deep-equal results for identical arguments and does not mutate inputs", () => {
    fc.assert(
      fc.property(phaseArb, elapsedArb, orderArb, fc.boolean(), (phase, elapsed, order, reduced) => {
        const orderCopy = [...order];
        const first = phaseState(phase, elapsed, order, reduced);
        const second = phaseState(phase, elapsed, order, reduced);
        expect(second).toEqual(first);
        expect(order).toEqual(orderCopy);
      }),
      { numRuns: 200 },
    );
  });
});
