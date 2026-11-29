/**
 * Property 9: Window lighting is deterministic per building.
 *
 * **Validates: Requirements 9.3**
 */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { WINDOW_CELLS, WINDOW_COLS, windowCells, windowColumns, windowLevels } from "../windowGrid";

// --- Constants ---
/** Lit share over a large sample must sit around LIT_RATIO (0.62). */
const MIN_LIT_SHARE = 0.5;
const MAX_LIT_SHARE = 0.75;
const SAMPLE_BUILDINGS = 200;

describe("Property 9: window lighting", () => {
  it("returns element-wise equal arrays for the same id and count", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 40 }), fc.nat({ max: 200 }), (id, count) => {
        const first  = windowCells(id, count);
        const second = windowCells(id, count);
        expect(first).toHaveLength(count);
        expect(second).toEqual(first);
      }),
    );
  });

  it("lights between 50% and 75% of windows over a large sample", () => {
    let lit = 0;
    for (let b = 0; b < SAMPLE_BUILDINGS; b += 1) lit += windowCells(`fn-${b}`, WINDOW_CELLS).filter(Boolean).length;
    const share = lit / (SAMPLE_BUILDINGS * WINDOW_CELLS);
    expect(share).toBeGreaterThan(MIN_LIT_SHARE);
    expect(share).toBeLessThan(MAX_LIT_SHARE);
  });
  it("varies brightness slightly between lit windows, deterministically", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 40 }), (id) => {
        const levels = windowLevels(id, WINDOW_CELLS);
        expect(windowLevels(id, WINDOW_CELLS)).toEqual(levels);
        levels.forEach((level) => { expect(level === 0 || (level >= 0.65 && level <= 1)).toBe(true); });
        expect(windowCells(id, WINDOW_CELLS)).toEqual(levels.map((l) => l > 0));
      }),
    );
  });
  it("derives 3 to 6 columns per face from building width", () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 10, noNaN: true }), (width) => {
        const cols = windowColumns(width);
        expect(cols).toBeGreaterThanOrEqual(3);
        expect(cols).toBeLessThanOrEqual(WINDOW_COLS);
      }),
    );
    expect(windowColumns(1.44)).toBe(3);
    expect(windowColumns(3.6)).toBe(6);
  });
});
