/**
 * Property-based test for the monster bob under Reduced_Motion.
 *
 * **Feature: necro-visual-world, Property 9: Reduced motion freezes the monster bob offset**
 * **Validates: Requirements 8.4**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { bobOffset } from "../../../entities/bob.ts";

const time = fc.double({ min: 0, max: 1e4, noNaN: true });
const speed = fc.double({ min: 0.1, max: 10, noNaN: true });
const amplitude = fc.double({ min: 0.01, max: 5, noNaN: true });

describe("Property 9: reduced motion freezes the bob offset", () => {
  it("offset is equal (zero) at any two times when reduced motion is active", () => {
    fc.assert(
      fc.property(time, time, speed, amplitude, (t1, t2, s, a) => {
        expect(bobOffset(t1, s, a, true)).toBe(bobOffset(t2, s, a, true));
      }),
      { numRuns: 100 },
    );
  });

  it("offset can differ between two times when reduced motion is inactive", () => {
    fc.assert(
      fc.property(speed, amplitude, (s, a) => {
        // sin peaks at pi/2 and is zero at 0, so these two times always differ.
        const peak = Math.PI / 2 / s;
        expect(bobOffset(0, s, a, false)).not.toBe(bobOffset(peak, s, a, false));
      }),
      { numRuns: 100 },
    );
  });
});
