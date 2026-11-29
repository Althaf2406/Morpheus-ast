/**
 * Font bundle scan: bundled fonts only, no CDN, no banned families.
 * **Validates: Requirements 3.6, 3.7**
 */
import { describe, expect, it } from "vitest";
import { FONT_LABEL, FONT_MONO, FONT_PROSE } from "../fonts.ts";
import { readSource } from "./srcFiles.ts";

const BANNED = /\b(inter|roboto|arial|system-ui)\b/i;

describe("font bundle", () => {
  const sources = { "fonts.ts": readSource("design/fonts.ts"), "typography.css": readSource("design/typography.css") };

  for (const [name, text] of Object.entries(sources)) {
    it(`${name} has no http/https URL`, () => {
      expect(text).not.toMatch(/https?:/i);
    });
    it(`${name} names no banned family`, () => {
      expect(text).not.toMatch(BANNED);
    });
  }

  it("fonts.ts imports the bundled @fontsource weights", () => {
    const text = sources["fonts.ts"];
    expect(text).toContain("@fontsource/barlow-condensed/600.css");
    expect(text).toContain("@fontsource/barlow-condensed/700.css");
    expect(text).toContain("@fontsource/ibm-plex-mono/400.css");
    expect(text).toContain("@fontsource/ibm-plex-sans/400.css");
  });

  it("font constants use generic fallbacks only", () => {
    expect(FONT_LABEL).toBe("'Barlow Condensed', sans-serif");
    expect(FONT_MONO).toBe("'IBM Plex Mono', monospace");
    expect(FONT_PROSE).toBe("'IBM Plex Sans', serif");
  });

  it("typography.css declares the label, heading, mono, and prose classes", () => {
    const css = sources["typography.css"];
    for (const cls of [".is-label", ".is-heading", ".is-mono", ".is-prose"]) expect(css).toContain(cls);
    expect(css).toContain("tabular-nums");
    expect(css).toContain("uppercase");
  });
});
