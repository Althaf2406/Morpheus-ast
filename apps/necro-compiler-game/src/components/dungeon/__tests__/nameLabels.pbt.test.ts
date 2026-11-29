/**
 * Property-based test for the Label_Visibility_Rule.
 *
 * **Feature: necro-visual-world, Property 10: Label visibility is hovered-or-selected-or-boss**
 * **Validates: Requirements 8.6, 8.7**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { isLabelVisible } from "../nameLabels.ts";

describe("Property 10: label visibility is hovered-or-selected-or-boss", () => {
  it("is true iff at least one of the three flags is true", () => {
    fc.assert(
      fc.property(fc.boolean(), fc.boolean(), fc.boolean(), (h, s, b) => {
        expect(isLabelVisible(h, s, b)).toBe(h || s || b);
      }),
      { numRuns: 100 },
    );
  });
});

describe("isLabelVisible cases", () => {
  it("shows for hovered", () => {
    expect(isLabelVisible(true, false, false)).toBe(true);
  });
  it("shows for selected", () => {
    expect(isLabelVisible(false, true, false)).toBe(true);
  });
  it("shows for Boss", () => {
    expect(isLabelVisible(false, false, true)).toBe(true);
  });
  it("hides when none apply", () => {
    expect(isLabelVisible(false, false, false)).toBe(false);
  });
});
