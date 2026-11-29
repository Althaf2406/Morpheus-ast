/**
 * Properties 15-18: Cast_VFX reducer (reverse, determinism, reduced motion, end state).
 * **Validates: Requirements 11.2, 11.3, 11.4, 11.5**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { castVfxState, CAST_VFX_DURATION_MS, VFX_PHASES, pulse, type CastVfxState, type VfxDirection } from "../castVfx.ts";

// --- Generators ---
const inRangeArb = fc.double({ min: 0, max: CAST_VFX_DURATION_MS, noNaN: true });
const anyElapsedArb = fc.double({ min: -10_000, max: 100_000, noNaN: true });
const lateArb = fc.double({ min: CAST_VFX_DURATION_MS, max: 1_000_000, noNaN: true });
const directionArb = fc.constantFrom<VfxDirection>("CAST", "UNDO");

const KEYS = Object.keys(VFX_PHASES) as (keyof CastVfxState)[];
const ALL_ONE = Object.fromEntries(KEYS.map((k) => [k, 1]));
const ALL_ZERO = Object.fromEntries(KEYS.map((k) => [k, 0]));

describe("Property 15: undo is the time-reverse of cast", () => {
  it("UNDO(t) equals CAST(D - t)", () => {
    fc.assert(
      fc.property(inRangeArb, (t) => {
        expect(castVfxState(t, "UNDO", false)).toEqual(
          castVfxState(CAST_VFX_DURATION_MS - t, "CAST", false),
        );
      }),
    );
  });
});

describe("Property 16: deterministic pure function", () => {
  it("same inputs yield deep-equal results", () => {
    fc.assert(
      fc.property(anyElapsedArb, directionArb, fc.boolean(), (t, dir, reduced) => {
        expect(castVfxState(t, dir, reduced)).toEqual(castVfxState(t, dir, reduced));
      }),
    );
  });
});

describe("Property 17: reduced motion shows the final state", () => {
  it("state at 0 equals state at D", () => {
    fc.assert(
      fc.property(directionArb, (dir) => {
        expect(castVfxState(0, dir, true)).toEqual(castVfxState(CAST_VFX_DURATION_MS, dir, true));
      }),
    );
  });
});

describe("Property 18: elapsed at or beyond duration yields the final state", () => {
  it("any two elapsed times >= D are deep-equal per direction", () => {
    fc.assert(
      fc.property(lateArb, lateArb, directionArb, (a, b, dir) => {
        expect(castVfxState(a, dir, false)).toEqual(castVfxState(b, dir, false));
      }),
    );
  });
});

describe("Cast_VFX unit examples", () => {
  it("start and end for CAST, total 1.4 s", () => {
    expect(CAST_VFX_DURATION_MS).toBe(1400);
    expect(castVfxState(0, "CAST", false)).toEqual(ALL_ZERO);
    expect(castVfxState(CAST_VFX_DURATION_MS, "CAST", false)).toEqual(ALL_ONE);
  });
  it("phases follow the timeline: anticipation, beam, then burst, flash and dissolve", () => {
    const at = (ms: number) => castVfxState(ms, "CAST", false);
    expect(at(75).anticipation).toBeCloseTo(0.5);
    expect(at(75).beam).toBe(0);
    expect(at(300).anticipation).toBe(1);
    expect(at(300).beam).toBeCloseTo(0.5);
    expect(at(300).burst).toBe(0);
    expect(at(800).dissolve).toBeCloseTo(0.5);
    expect(at(800).burst).toBeGreaterThan(0.8);
    expect(at(1150).dissolve).toBe(1);
  });
  it("pulse is 0 at both ends and positive inside", () => {
    expect(pulse(0)).toBe(0);
    expect(pulse(1)).toBe(0);
    expect(pulse(0.5)).toBeGreaterThan(0);
  });
  it("UNDO runs in reverse", () => {
    expect(castVfxState(0, "UNDO", false)).toEqual(ALL_ONE);
    expect(castVfxState(CAST_VFX_DURATION_MS, "UNDO", false)).toEqual(ALL_ZERO);
  });

  it("reduced motion returns the final state for each direction", () => {
    expect(castVfxState(100, "CAST", true)).toEqual(ALL_ONE);
    expect(castVfxState(100, "UNDO", true)).toEqual(ALL_ZERO);
  });
});
