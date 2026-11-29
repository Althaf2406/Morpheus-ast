/** Property tests for pure dial geometry. */
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { GAUGE_MAX_ANGLE_DEG, GAUGE_MIN_ANGLE_DEG } from "../gaugeMath.ts";
import { ZONES, arcPath, buildTicks, polar, sweepProgress } from "../gaugeTicks.ts";
describe("gauge tick geometry", () => {
  const ticks = buildTicks(100, 100, 80, 9, 4);
  it("has 51 ticks: 11 major (every 10) and 40 minor (every 2)", () => {
    expect(ticks).toHaveLength(51);
    expect(ticks.filter((t) => t.major).map((t) => t.value)).toEqual([0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
    expect(ticks.filter((t) => !t.major)).toHaveLength(40);
  });
  it("spans the 240 degree sweep with outer points on the circle and longer major ticks", () => {
    expect(ticks[0]?.angle).toBe(GAUGE_MIN_ANGLE_DEG);
    expect(ticks[50]?.angle).toBe(GAUGE_MAX_ANGLE_DEG);
    for (const t of ticks) {
      expect(Math.hypot(t.outer.x - 100, t.outer.y - 100)).toBeCloseTo(80, 9);
      expect(Math.hypot(t.inner.x - 100, t.inner.y - 100)).toBeCloseTo(t.major ? 71 : 76, 9);
    }
  });
  it("polar points sit at radius r for any angle", () => {
    fc.assert(fc.property(fc.double({ min: -360, max: 360, noNaN: true }), fc.double({ min: 1, max: 200, noNaN: true }), (a, r) => {
      const p = polar(10, 20, r, a);
      expect(Math.hypot(p.x - 10, p.y - 20)).toBeCloseTo(r, 6);
    }));
  });
});
describe("zones and arcs", () => {
  it("zones tile 0..100 contiguously: safe, caution, danger", () => {
    expect(ZONES.map((z) => [z.tone, z.from, z.to])).toEqual([["safe", 0, 30], ["caution", 30, 60], ["danger", 60, 100]]);
  });
  it("arc paths start/end at the value points and use the large-arc flag only past 180 degrees", () => {
    expect(arcPath(100, 100, 80, 0, 30)).toMatch(/^M [\d.]+ [\d.]+ A 80 80 0 0 1 [\d.]+ [\d.]+$/);
    expect(arcPath(100, 100, 80, 0, 100)).toMatch(/ A 80 80 0 1 1 /);
    const start = polar(100, 100, 80, GAUGE_MIN_ANGLE_DEG);
    expect(arcPath(100, 100, 80, 0, 30)).toContain(`M ${start.x.toFixed(3)} ${start.y.toFixed(3)}`);
  });
});
describe("sweepProgress", () => {
  it("starts at 0, ends at 1, overshoots slightly, and clamps t", () => {
    expect(sweepProgress(0)).toBeCloseTo(0, 12);
    expect(sweepProgress(1)).toBeCloseTo(1, 12);
    expect(sweepProgress(-5)).toBeCloseTo(0, 12);
    expect(sweepProgress(9)).toBeCloseTo(1, 12);
    fc.assert(fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (t) => {
      expect(sweepProgress(t)).toBeLessThan(1.1);
      expect(sweepProgress(t)).toBeGreaterThan(-1e-9);
    }));
  });
});
