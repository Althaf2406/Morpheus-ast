// @vitest-environment node
/**
 * Property 22: Contrast ratio is symmetric and bounded below by 1.
 *
 * **Validates: Requirements 14.3**
 */
import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { contrastRatio } from "../contrast";

const hexColor = fc
  .integer({ min: 0, max: 0xffffff })
  .map((n) => "#" + n.toString(16).padStart(6, "0"));

describe("Property 22: contrastRatio is symmetric and >= 1", () => {
  it("contrastRatio(a, b) equals contrastRatio(b, a)", () => {
    fc.assert(
      fc.property(hexColor, hexColor, (a, b) => {
        expect(contrastRatio(a, b)).toBe(contrastRatio(b, a));
      }),
      { numRuns: 200 },
    );
  });

  it("contrastRatio(a, b) is at least 1 (and at most 21)", () => {
    fc.assert(
      fc.property(hexColor, hexColor, (a, b) => {
        const ratio = contrastRatio(a, b);
        expect(ratio).toBeGreaterThanOrEqual(1);
        expect(ratio).toBeLessThanOrEqual(21 + 1e-9);
      }),
      { numRuns: 200 },
    );
  });
});
