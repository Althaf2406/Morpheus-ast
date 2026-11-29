/**
 * Property-based test: generated CSS variables mirror the Design_Tokens source.
 *
 * **Feature: necro-visual-world, Property 1: CSS variables mirror Design_Tokens**
 * **Validates: Requirements 2.5**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { CSS_VARS, PALETTE, SPACING_SCALE, TYPE_SCALE, tokensStyle } from "../tokens.ts";

const kebab = (name: string): string => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const style = tokensStyle as unknown as Readonly<Record<string, string>>;

describe("Property 1: CSS variables mirror Design_Tokens", () => {
  it("every palette entry is exposed as the same value", () => {
    fc.assert(
      fc.property(fc.constantFrom(...Object.entries(PALETTE)), ([name, hex]) => {
        const key = `--iw-${kebab(name)}`;
        expect(CSS_VARS[key]).toBe(hex);
        expect(style[key]).toBe(hex);
      }),
      { numRuns: 100 },
    );
  });

  it("every type-scale entry is exposed in px", () => {
    fc.assert(
      fc.property(fc.constantFrom(...TYPE_SCALE), (n) => {
        expect(CSS_VARS[`--iw-size-${n}`]).toBe(`${n}px`);
        expect(style[`--iw-size-${n}`]).toBe(`${n}px`);
      }),
      { numRuns: 100 },
    );
  });

  it("every spacing-scale entry is exposed in px", () => {
    fc.assert(
      fc.property(fc.constantFrom(...SPACING_SCALE), (n) => {
        expect(CSS_VARS[`--iw-space-${n}`]).toBe(`${n}px`);
        expect(style[`--iw-space-${n}`]).toBe(`${n}px`);
      }),
      { numRuns: 100 },
    );
  });
});
