/**
 * Property 20: Reduced motion freezes ambient drift.
 * **Feature: necro-visual-world, Property 20: Reduced motion freezes ambient drift**
 * **Validates: Requirements 13.4**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { driftOffset } from "../atmosphereDrift.ts";

// --- Generators ---
const timeArb = fc.double({ min: 0, max: 1_000_000, noNaN: true });
const phaseArb = fc.double({ min: -100, max: 100, noNaN: true });

describe("Property 20: Reduced motion freezes ambient drift", () => {
  it("offset is equal at any two times when Reduced_Motion is active", () => {
    fc.assert(
      fc.property(timeArb, timeArb, phaseArb, (t1, t2, phase) => {
        expect(driftOffset(t1, true, phase)).toEqual(driftOffset(t2, true, phase));
      }),
      { numRuns: 100 },
    );
  });

  it("offset varies with time when Reduced_Motion is off (guards against a vacuous pass)", () => {
    expect(driftOffset(0, false)).not.toEqual(driftOffset(10, false));
  });
});
