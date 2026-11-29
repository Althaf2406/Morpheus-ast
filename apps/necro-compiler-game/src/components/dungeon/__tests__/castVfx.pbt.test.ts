/**
 * Properties 15-18: Cast_VFX reducer (reverse, determinism, reduced motion, end state).
 * **Validates: Requirements 11.2, 11.3, 11.4, 11.5**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { castVfxState, CAST_VFX_DURATION_MS, type VfxDirection } from "../castVfx.ts";

// --- Generators ---
const inRangeArb = fc.double({ min: 0, max: CAST_VFX_DURATION_MS, noNaN: true });
const anyElapsedArb = fc.double({ min: -10_000, max: 100_000, noNaN: true });
const lateArb = fc.double({ min: CAST_VFX_DURATION_MS, max: 1_000_000, noNaN: true });
const directionArb = fc.constantFrom<VfxDirection>("CAST", "UNDO");

const ALL_ONE = { beam: 1, burst: 1, dissolve: 1, roomTintFade: 1, tallyFlash: 1 };
const ALL_ZERO = { beam: 0, burst: 0, dissolve: 0, roomTintFade: 0, tallyFlash: 0 };

describe("Property 15: undo is the time-reverse of cast", () => {
  it("UNDO(t) equals CAST(900 - t)", () => {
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
  it("state at 0 equals state at 900", () => {
    fc.assert(
      fc.property(directionArb, (dir) => {
        expect(castVfxState(0, dir, true)).toEqual(castVfxState(CAST_VFX_DURATION_MS, dir, true));
      }),
    );
  });
});

describe("Property 18: elapsed at or beyond duration yields the final state", () => {
  it("any two elapsed times >= 900 are deep-equal per direction", () => {
    fc.assert(
      fc.property(lateArb, lateArb, directionArb, (a, b, dir) => {
        expect(castVfxState(a, dir, false)).toEqual(castVfxState(b, dir, false));
      }),
    );
  });
});

describe("Cast_VFX unit examples", () => {
  it("start, midpoint, and end for CAST", () => {
    expect(castVfxState(0, "CAST", false)).toEqual(ALL_ZERO);
    expect(castVfxState(450, "CAST", false)).toEqual({
      beam: 0.5, burst: 0.5, dissolve: 0.5, roomTintFade: 0.5, tallyFlash: 0.5,
    });
    expect(castVfxState(900, "CAST", false)).toEqual(ALL_ONE);
  });

  it("UNDO runs in reverse", () => {
    expect(castVfxState(0, "UNDO", false)).toEqual(ALL_ONE);
    expect(castVfxState(900, "UNDO", false)).toEqual(ALL_ZERO);
  });

  it("reduced motion returns the final state for each direction", () => {
    expect(castVfxState(100, "CAST", true)).toEqual(ALL_ONE);
    expect(castVfxState(100, "UNDO", true)).toEqual(ALL_ZERO);
  });
});
