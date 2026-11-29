/**
 * Palette contrast enumeration (finite fixed palette, so an example test).
 * **Validates: Requirements 14.3**
 */
import { describe, expect, it } from "vitest";
import { contrastRatio } from "../contrast.ts";
import { LARGE_TEXT_PX, PALETTE, type PaletteKey } from "../tokens.ts";
import { readSource } from "./srcFiles.ts";

const SMALL_TEXT: readonly PaletteKey[] = ["label", "muted", "sodium", "safe", "caution", "phosphor"];
const SURFACES: readonly PaletteKey[] = ["night", "board", "rail"];
// muted is only placed on night and board (design system); label et al. also on rail.
const EXCLUDED = new Set(["muted/rail"]);

describe("palette contrast", () => {
  for (const fg of SMALL_TEXT) {
    for (const bg of SURFACES) {
      if (EXCLUDED.has(`${fg}/${bg}`)) continue;
      it(`${fg} on ${bg} meets 4.5:1`, () => {
        expect(contrastRatio(PALETTE[fg], PALETTE[bg])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("the id-tag pair (caution on night) meets 4.5:1", () => {
    expect(contrastRatio(PALETTE.caution, PALETTE.night)).toBeGreaterThanOrEqual(4.5);
  });

  it("danger and info reach 3:1 on night and board (large text only)", () => {
    for (const fg of ["danger", "info"] as const) {
      for (const bg of ["night", "board"] as const) {
        expect(contrastRatio(PALETTE[fg], PALETTE[bg])).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("large text threshold is 22px", () => {
    expect(LARGE_TEXT_PX).toBe(22);
  });

  it("design CSS never uses danger or info as a text color", () => {
    for (const file of ["design/panel.css", "design/typography.css"]) {
      expect(readSource(file)).not.toMatch(/(^|[;{\s])color:\s*var\(--is-(danger|info)\)/);
    }
  });
});
