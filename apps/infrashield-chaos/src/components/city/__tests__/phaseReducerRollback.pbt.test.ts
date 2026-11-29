import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { PHASE_DURATION_MS, phaseState } from "../phaseReducer";

// --- Generators ---

const durationMs = PHASE_DURATION_MS.patch;
const elapsedArb = fc.oneof(
  fc.double({ min: 0, max: durationMs, noNaN: true }),
  fc.constantFrom(0, durationMs),
);
const orderArb = fc.array(fc.string({ maxLength: 8 }), { maxLength: 30 });

// --- Property 16 ---

describe("Phase_Reducer rollback", () => {
  /**
   * Feature: infrashield-visual-world, Property 16: Rollback is the time-reverse of patch
   * **Validates: Requirements 11.4, 12.7**
   */
  it("rollback at t deep-equals patch at (patch duration - t) without Reduced_Motion", () => {
    fc.assert(
      fc.property(elapsedArb, orderArb, (t, order) => {
        expect(phaseState("rollback", t, order, false)).toEqual(
          phaseState("patch", durationMs - t, order, false),
        );
      }),
      { numRuns: 200 },
    );
  });

  it("rollback starts at the final patch state and ends at the initial patch state", () => {
    const order = ["a", "b", "c"];
    expect(phaseState("rollback", 0, order, false)).toEqual(phaseState("patch", durationMs, order, false));
    expect(phaseState("rollback", durationMs, order, false)).toEqual(phaseState("patch", 0, order, false));
  });
});
