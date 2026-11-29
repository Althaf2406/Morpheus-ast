/**
 * Property-based test: Fault_Selector navigation.
 *
 * **Feature: infrashield-visual-world, Property 3: Fault_Selector navigation is bounded and non-wrapping**
 * **Validates: Requirements 5.2, 5.3, 5.4, 14.6**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { nextSelectorIndex, type NavKey } from "../faultSelectorNav.ts";

const LENGTH = 4;
const indexArb = fc.integer({ min: 0, max: LENGTH - 1 });

describe("Property 3: Fault_Selector navigation is bounded and non-wrapping", () => {
  it("stays within [0, length) for every key", () => {
    fc.assert(
      fc.property(
        indexArb,
        fc.constantFrom<NavKey>("ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown", "Home", "End"),
        (current, key) => {
          const next = nextSelectorIndex(current, key, LENGTH);
          expect(next).toBeGreaterThanOrEqual(0);
          expect(next).toBeLessThan(LENGTH);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("decrements by one on ArrowLeft/ArrowUp, clamping at 0", () => {
    fc.assert(
      fc.property(indexArb, fc.constantFrom<NavKey>("ArrowLeft", "ArrowUp"), (current, key) => {
        expect(nextSelectorIndex(current, key, LENGTH)).toBe(Math.max(0, current - 1));
      }),
      { numRuns: 100 },
    );
  });

  it("increments by one on ArrowRight/ArrowDown, clamping at length - 1", () => {
    fc.assert(
      fc.property(indexArb, fc.constantFrom<NavKey>("ArrowRight", "ArrowDown"), (current, key) => {
        expect(nextSelectorIndex(current, key, LENGTH)).toBe(Math.min(LENGTH - 1, current + 1));
      }),
      { numRuns: 100 },
    );
  });

  it("returns 0 on Home and length - 1 on End", () => {
    fc.assert(
      fc.property(indexArb, (current) => {
        expect(nextSelectorIndex(current, "Home", LENGTH)).toBe(0);
        expect(nextSelectorIndex(current, "End", LENGTH)).toBe(LENGTH - 1);
      }),
      { numRuns: 100 },
    );
  });
});
