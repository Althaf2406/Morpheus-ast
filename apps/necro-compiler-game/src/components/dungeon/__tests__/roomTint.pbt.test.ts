/**
 * Property and unit tests for the Room_Tint_Map.
 *
 * **Feature: necro-visual-world, Property 13: Room_Tint_Map covers every Dominant_Finding and the clean state with a valid wall-height scale**
 * **Feature: necro-visual-world, Property 14: Dominant finding resolves ties by the fixed order and tint follows it**
 * **Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { PALETTE } from "../../../design/tokens.ts";
import {
  ROOM_TINT_MAP,
  dominantFinding,
  tintFor,
  type DominantFinding,
  type FindingCategoryTag,
} from "../roomTint.ts";

const TIE_ORDER: readonly FindingCategoryTag[] = [
  "uncaught",
  "unused-var",
  "loose-eq",
  "empty-catch",
  "var",
];
const ALL: readonly DominantFinding[] = [...TIE_ORDER, "none"];
const EXPECTED_COLORS: Readonly<Record<DominantFinding, string>> = {
  uncaught: PALETTE.blood,
  "unused-var": "#5f8f2a",
  "loose-eq": PALETTE.spectral,
  "empty-catch": "#4fb3d9",
  var: PALETTE.parchment,
  none: "#241d22",
};

const tagArb = fc.constantFrom(...TIE_ORDER);
const tagsArb = fc.array(tagArb, { maxLength: 30 });

function countOf(list: readonly FindingCategoryTag[], tag: FindingCategoryTag): number {
  return list.filter((t) => t === tag).length;
}

describe("Property 13: tint map covers every dominant finding", () => {
  it("has a documented color and finite positive wall height scale for each value", () => {
    fc.assert(
      fc.property(fc.constantFrom(...ALL), (key) => {
        const entry = ROOM_TINT_MAP[key];
        expect(entry).toBeDefined();
        expect(Number.isFinite(entry.wallHeightScale)).toBe(true);
        expect(entry.wallHeightScale).toBeGreaterThan(0);
        expect(entry.color).toBe(EXPECTED_COLORS[key]);
      }),
      { numRuns: 100 },
    );
  });
});

describe("Property 14: ties resolve by the fixed order and tint follows", () => {
  it("returns the first tag in tie order among those with the highest count", () => {
    fc.assert(
      fc.property(tagsArb, (list) => {
        const result = dominantFinding(list);
        if (list.length === 0) {
          expect(result).toBe("none");
          return;
        }
        const max = Math.max(...TIE_ORDER.map((t) => countOf(list, t)));
        const expected = TIE_ORDER.find((t) => countOf(list, t) === max);
        expect(result).toBe(expected);
      }),
      { numRuns: 100 },
    );
  });

  it("tintFor on two lists returns each list's own dominant tint", () => {
    fc.assert(
      fc.property(tagsArb, tagsArb, (a, b) => {
        expect(tintFor(a)).toBe(ROOM_TINT_MAP[dominantFinding(a)]);
        expect(tintFor(b)).toBe(ROOM_TINT_MAP[dominantFinding(b)]);
      }),
      { numRuns: 100 },
    );
  });
});

describe("room tint unit cases", () => {
  it.each(TIE_ORDER)("a single %s finding is dominant and tinted by its entry", (tag) => {
    expect(dominantFinding([tag])).toBe(tag);
    expect(tintFor([tag])).toEqual({
      color: EXPECTED_COLORS[tag],
      wallHeightScale: ROOM_TINT_MAP[tag].wallHeightScale,
    });
  });

  it("a clean room reads as none with dark stone and the lowest wall", () => {
    expect(dominantFinding([])).toBe("none");
    expect(tintFor([]).color).toBe(EXPECTED_COLORS.none);
    expect(tintFor([]).wallHeightScale).toBe(0.8);
  });

  it("a tie resolves in the documented order", () => {
    expect(dominantFinding(["var", "empty-catch"])).toBe("empty-catch");
    expect(dominantFinding(["var", "uncaught", "loose-eq"])).toBe("uncaught");
  });

  it("a higher count beats an earlier tie-order tag", () => {
    expect(dominantFinding(["uncaught", "var", "var"])).toBe("var");
  });

  it("wall height scales match the design", () => {
    expect(ALL.map((k) => ROOM_TINT_MAP[k].wallHeightScale)).toEqual([
      1.15, 0.9, 1.0, 1.05, 0.95, 0.8,
    ]);
  });
});
