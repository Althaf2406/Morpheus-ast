/**
 * Property-based test: Gauge clamping and linear needle mapping.
 *
 * **Feature: infrashield-visual-world, Property 6: Gauge clamps and maps linearly, with non-finite input defined as zero**
 * **Validates: Requirements 6.2, 6.3, 6.4, 14.7**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import {
  GAUGE_MAX_ANGLE_DEG,
  GAUGE_MIN_ANGLE_DEG,
  clampGauge,
  needleAngle,
} from "../gaugeMath.ts";

const SPAN = GAUGE_MAX_ANGLE_DEG - GAUGE_MIN_ANGLE_DEG;

describe("Property 6: Gauge clamps and maps linearly, with non-finite input defined as zero", () => {
  it("clamps any finite number into [0, 100] and leaves in-range values unchanged", () => {
    fc.assert(
      fc.property(fc.double({ noNaN: true, noDefaultInfinity: true }), (v) => {
        const c = clampGauge(v);
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThanOrEqual(100);
        if (v >= 0 && v <= 100) expect(c === v).toBe(true);
        if (v < 0) expect(c).toBe(0);
        if (v > 100) expect(c).toBe(100);
      }),
      { numRuns: 100 },
    );
  });

  it("maps NaN and +/-Infinity to 0", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY),
        (v) => {
          expect(clampGauge(v)).toBe(0);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("maps the clamped value linearly onto the angle range", () => {
    expect(needleAngle(0)).toBe(GAUGE_MIN_ANGLE_DEG);
    expect(needleAngle(100)).toBe(GAUGE_MAX_ANGLE_DEG);
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 100, noNaN: true }),
        fc.double({ min: 0, max: 100, noNaN: true }),
        (a, b) => {
          const angle = needleAngle(a);
          expect(angle).toBeGreaterThanOrEqual(GAUGE_MIN_ANGLE_DEG);
          expect(angle).toBeLessThanOrEqual(GAUGE_MAX_ANGLE_DEG);
          expect(angle).toBeCloseTo(GAUGE_MIN_ANGLE_DEG + (a / 100) * SPAN, 9);
          // Monotonic and linear: angle difference is proportional to value difference.
          expect(needleAngle(b) - angle).toBeCloseTo(((b - a) / 100) * SPAN, 9);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("composes: needleAngle(clampGauge(v)) stays in range for any double, including non-finite", () => {
    fc.assert(
      fc.property(fc.double(), (v) => {
        const angle = needleAngle(clampGauge(v));
        expect(angle).toBeGreaterThanOrEqual(GAUGE_MIN_ANGLE_DEG);
        expect(angle).toBeLessThanOrEqual(GAUGE_MAX_ANGLE_DEG);
        if (!Number.isFinite(v)) expect(angle).toBe(GAUGE_MIN_ANGLE_DEG);
      }),
      { numRuns: 100 },
    );
  });
});
