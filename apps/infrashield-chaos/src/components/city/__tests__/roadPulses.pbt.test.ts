/**
 * Property 10: Road pulses never exceed the fixed cap.
 *
 * **Validates: Requirements 9.6, 9.7**
 */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { MAX_ROAD_PULSES, pulseCount, pulseEdgeIndex } from "../roadPulses";

describe("Property 10: road pulse cap", () => {
  it("never exceeds MAX_ROAD_PULSES and equals min(roads, cap)", () => {
    expect(MAX_ROAD_PULSES).toBe(64);
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1_000_000_000 }), (roads) => {
        const n = pulseCount(roads);
        expect(n).toBeLessThanOrEqual(MAX_ROAD_PULSES);
        expect(n).toBe(Math.min(roads, MAX_ROAD_PULSES));
      }),
      { numRuns: 100 }
    );
  });

  it("every pulse maps to a valid road index", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 100_000 }), (roads) => {
        const n = pulseCount(roads);
        for (let k = 0; k < n; k += 1) {
          const idx = pulseEdgeIndex(k, roads);
          expect(idx).toBeGreaterThanOrEqual(0);
          expect(idx).toBeLessThan(roads);
        }
      }),
      { numRuns: 100 }
    );
  });
});
