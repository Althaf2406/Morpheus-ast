/**
 * Property 5: Bottom_Sheet tab taps follow the collapse/expand transition table.
 * **Validates: Requirements 4.5, 4.6, 4.7**
 *
 * Property 6: Small-screen classification matches the 768px threshold.
 * **Validates: Requirements 4.1, 4.2, 4.8**
 */
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  PEEK_STATE,
  SMALL_SCREEN_MAX_PX,
  isSmallScreen,
  nextSheetState,
  type SheetState,
} from "../bottomSheetState.ts";

const RUNS = { numRuns: 100 };
const tabArb = fc.string({ minLength: 1, maxLength: 12 });
const stateArb: fc.Arbitrary<SheetState> = fc.oneof(
  fc.constant<SheetState>({ kind: "peek" }),
  tabArb.map((activeTab): SheetState => ({ kind: "expanded", activeTab })),
);

describe("Property 5: nextSheetState transition table", () => {
  it("expands on the tapped tab unless already expanded on exactly that tab", () => {
    fc.assert(
      fc.property(stateArb, tabArb, (state, tab) => {
        const next = nextSheetState(state, tab);
        const sameTab = state.kind === "expanded" && state.activeTab === tab;
        expect(next).toEqual(sameTab ? { kind: "peek" } : { kind: "expanded", activeTab: tab });
      }),
      RUNS,
    );
  });
  it("does not mutate the input state", () => {
    fc.assert(
      fc.property(stateArb, tabArb, (state, tab) => {
        const copy = structuredClone(state);
        nextSheetState(state, tab);
        expect(state).toEqual(copy);
      }),
      RUNS,
    );
  });
});

describe("Property 6: isSmallScreen matches the 768px threshold", () => {
  it("is true iff width < 768", () => {
    fc.assert(
      fc.property(fc.nat({ max: 10_000 }), (w) => {
        expect(isSmallScreen(w)).toBe(w < 768);
      }),
      RUNS,
    );
  });
  it("agrees with the max-width media query used by useIsSmallScreen", () => {
    fc.assert(
      fc.property(fc.nat({ max: 10_000 }), (w) => {
        const queryMatches = w <= SMALL_SCREEN_MAX_PX - 1;
        expect(isSmallScreen(w)).toBe(queryMatches);
      }),
      RUNS,
    );
  });
});

describe("Bottom_Sheet unit examples", () => {
  it("starts in peek and expands on the first tap", () => {
    expect(nextSheetState(PEEK_STATE, "a")).toEqual({ kind: "expanded", activeTab: "a" });
  });
  it("collapses when the active tab is tapped again", () => {
    expect(nextSheetState({ kind: "expanded", activeTab: "a" }, "a")).toEqual({ kind: "peek" });
  });
  it("switches tab when a different tab is tapped", () => {
    expect(nextSheetState({ kind: "expanded", activeTab: "a" }, "b")).toEqual({
      kind: "expanded",
      activeTab: "b",
    });
  });
  it("treats 767 as small and 768 as not small", () => {
    expect(isSmallScreen(767)).toBe(true);
    expect(isSmallScreen(768)).toBe(false);
    expect(isSmallScreen(0)).toBe(true);
    expect(SMALL_SCREEN_MAX_PX).toBe(768);
  });
});
