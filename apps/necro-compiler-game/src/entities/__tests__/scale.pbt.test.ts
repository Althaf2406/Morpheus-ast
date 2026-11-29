/**
 * Property-based test for the 1.6x monster radius.
 *
 * **Feature: necro-visual-world, Property 8: Monster radius is 1.6 times the prior formula's radius**
 * **Validates: Requirements 8.1**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { monsterRadius, scaleFor } from "../scale.ts";

// --- Prior (pre-feature) formula ---
function priorRadius(wallHeight: number, isBoss: boolean, severityScale: number): number {
  const scale = scaleFor(wallHeight);
  const height = isBoss ? scale.bossMonsterHeight : scale.regularMonsterHeight;
  return (height / 2) * severityScale;
}

describe("Property 8: monster radius is 1.6 times the prior radius", () => {
  it("monsterRadius === 1.6 * prior formula for any wall height, boss flag, severity scale", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1e-3, max: 1e4, noNaN: true }),
        fc.boolean(),
        fc.double({ min: 0.1, max: 3, noNaN: true }),
        (wallHeight, isBoss, severity) => {
          const expected = 1.6 * priorRadius(wallHeight, isBoss, severity);
          expect(monsterRadius(wallHeight, isBoss, severity)).toBeCloseTo(expected, 9);
        },
      ),
      { numRuns: 100 },
    );
  });
});
