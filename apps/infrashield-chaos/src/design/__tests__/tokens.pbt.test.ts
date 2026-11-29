/**
 * Property-based test: generated CSS variables mirror the Design_Tokens source.
 *
 * **Feature: infrashield-visual-world, Property 1: CSS variables mirror Design_Tokens**
 * **Validates: Requirements 2.4**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { CSS_VARS, PALETTE, applyCssVars } from "../tokens.ts";

describe("Property 1: CSS variables mirror Design_Tokens", () => {
  it("every palette entry is exposed in CSS_VARS with the same hex value", () => {
    fc.assert(
      fc.property(fc.constantFrom(...Object.entries(PALETTE)), ([key, hex]) => {
        expect(CSS_VARS[`--is-${key}`]).toBe(hex);
      }),
      { numRuns: 100 },
    );
  });

  it("applyCssVars writes the same value for every palette entry", () => {
    const applied = new Map<string, string>();
    const root = {
      setProperty: (name: string, value: string) => void applied.set(name, value),
    } as unknown as CSSStyleDeclaration;
    applyCssVars(root);
    fc.assert(
      fc.property(fc.constantFrom(...Object.entries(PALETTE)), ([key, hex]) => {
        expect(applied.get(`--is-${key}`)).toBe(hex);
      }),
      { numRuns: 100 },
    );
  });

  it("CSS_VARS has no entries beyond the palette", () => {
    expect(Object.keys(CSS_VARS).sort()).toEqual(
      Object.keys(PALETTE)
        .map((k) => `--is-${k}`)
        .sort(),
    );
  });
});
