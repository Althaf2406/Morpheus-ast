/**
 * Property 15 — Reduced motion always yields the final state.
 *
 * **Validates: Requirements 12.6**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { phaseState, PHASE_DURATION_MS, type AnimationPhase } from "../phaseReducer.ts";

// --- Generators ---

const phaseArb: fc.Arbitrary<AnimationPhase> = fc.constantFrom<AnimationPhase>(
  "idle",
  "fault",
  "patch",
  "rollback",
);

const orderArb = fc.uniqueArray(fc.string({ minLength: 1, maxLength: 8 }), { maxLength: 12 });

// Includes negatives, values past the duration, and non-finite numbers.
const elapsedArb = fc.oneof(
  fc.double({ min: -10_000, max: 10_000, noNaN: true }),
  fc.constantFrom(0, PHASE_DURATION_MS.fault, Infinity, -Infinity),
);

// --- Property 15 ---

describe("Property 15 — reduced motion always yields the final state", () => {
  it("returns deep-equal results for any two elapsed times", () => {
    fc.assert(
      fc.property(phaseArb, orderArb, elapsedArb, elapsedArb, (phase, order, a, b) => {
        expect(phaseState(phase, a, order, true)).toEqual(phaseState(phase, b, order, true));
      }),
      { numRuns: 100 },
    );
  });

  it("equals the phase's final state (evaluated at full duration with motion on)", () => {
    fc.assert(
      fc.property(phaseArb, orderArb, elapsedArb, (phase, order, elapsed) => {
        const final = phaseState(phase, PHASE_DURATION_MS[phase], order, false);
        expect(phaseState(phase, elapsed, order, true)).toEqual(final);
      }),
      { numRuns: 100 },
    );
  });
});
