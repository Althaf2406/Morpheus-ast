// @vitest-environment node
import { join } from "node:path";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { cssFiles, declarations, read, rel, rootTokens, siteRoot, withoutTokenBlock } from "./staticFiles";
/**
 * Feature: landing-core-story, Property 11: No color, spacing or motion-duration literal escapes the token file
 * Feature: landing-core-story, Property 12: Only allowed font sizes and font families are used
 *
 * Validates: Requirements 13.1, 13.2, 13.3, 13.4
 */
const SPACING_PROPS = [
  "margin", "margin-top", "margin-right", "margin-bottom", "margin-left", "padding", "padding-top",
  "padding-right", "padding-bottom", "padding-left", "gap", "row-gap", "column-gap", "inset", "top", "right",
  "bottom", "left",
];
const DURATION_PROPS = ["transition", "transition-duration", "transition-delay", "animation", "animation-duration", "animation-delay"];
const COLOR_PROPS = ["color", "background", "background-color", "border-color", "outline-color", "fill", "stroke"];
const RAW_LENGTH = /(?<![\w-])-?\d*\.?\d+(?:px|rem|em)\b/;
const RAW_TIME = /(?<![\w-])\d*\.?\d+m?s\b/;
const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\s*\(/;
/** -1px is the visually-hidden idiom and cannot be a spacing token. */
const SR_ONLY = "-1px";
const spacingEscapes = (css: string): string[] =>
  declarations(css, SPACING_PROPS).filter((v) => v !== SR_ONLY && RAW_LENGTH.test(v));
const durationEscapes = (css: string): string[] =>
  declarations(css, DURATION_PROPS).filter((v) => RAW_TIME.test(v.replace(/\b0m?s\b/g, "")));
const colorEscapes = (css: string): string[] => declarations(css, COLOR_PROPS).filter((v) => COLOR_LITERAL.test(v));
const ALLOWED_SIZES = [12, 14, 16, 18, 24, 32, 56];
const sizeToken = (n: number): string => `--fs-${n}`;
describe("Property 11: literals stay in the token file", () => {
  it("scans every site CSS file", () => {
    expect(cssFiles.length).toBeGreaterThan(10);
    const all = cssFiles.map((f) => withoutTokenBlock(f)).join("\n");
    expect(declarations(all, SPACING_PROPS).length).toBeGreaterThan(20);
    expect(declarations(all, DURATION_PROPS).length).toBeGreaterThan(3);
  });
  it("no spacing, duration or color literal appears outside the :root block of site.css", () => {
    for (const file of cssFiles) {
      const css = withoutTokenBlock(file);
      expect({ file: rel(file), spacing: spacingEscapes(css) }).toEqual({ file: rel(file), spacing: [] });
      expect({ file: rel(file), time: durationEscapes(css) }).toEqual({ file: rel(file), time: [] });
      expect({ file: rel(file), color: colorEscapes(css) }).toEqual({ file: rel(file), color: [] });
    }
  });
  it("the detectors flag any generated literal and accept var(--token)", () => {
    const px = fc.integer({ min: 1, max: 400 }).map((n) => `${n}px`);
    const ms = fc.integer({ min: 1, max: 900 }).map((n) => `${n}ms`);
    const hex = fc.integer({ min: 0, max: 0xffffff }).map((n) => `#${n.toString(16).padStart(6, "0")}`);
    const tok = fc.stringMatching(/^[a-z][a-z-]{0,10}[a-z]$/).map((n) => `var(--${n})`);
    fc.assert(
      fc.property(fc.constantFrom(...SPACING_PROPS), px, ms, hex, tok, (prop, p, m, h, t) => {
        expect(spacingEscapes(`.a { ${prop}: ${p}; }`)).toHaveLength(1);
        expect(durationEscapes(`.a { transition: opacity ${m} ease; }`)).toHaveLength(1);
        expect(colorEscapes(`.a { color: ${h}; }`)).toHaveLength(1);
        expect(spacingEscapes(`.a { ${prop}: ${t}; }`)).toEqual([]);
        expect(durationEscapes(`.a { transition: opacity ${t} ease; }`)).toEqual([]);
        expect(colorEscapes(`.a { color: ${t}; }`)).toEqual([]);
      }),
      { numRuns: 100 },
    );
  });
});
describe("Property 12: font sizes and families", () => {
  const css = read(join(siteRoot, "src", "site.css"));
  it("the :root type scale is exactly the allowed sizes", () => {
    const scale = Array.from(rootTokens(css)).filter(([k]) => k.startsWith("--fs-"));
    expect(scale.map(([k, v]) => [k, v])).toEqual(ALLOWED_SIZES.map((n) => [sizeToken(n), `${n}px`]));
  });
  it("every font-size declaration uses an allowed size token or an allowed px value", () => {
    const allowed = new Set([...ALLOWED_SIZES.map((n) => `var(${sizeToken(n)})`), ...ALLOWED_SIZES.map((n) => `${n}px`)]);
    for (const file of cssFiles) {
      const bad = declarations(withoutTokenBlock(file), ["font-size"]).filter((v) => !allowed.has(v));
      expect({ file: rel(file), bad }).toEqual({ file: rel(file), bad: [] });
    }
  });
  it("any declared font-size outside the allowed set is detected", () => {
    const allowed = new Set(ALLOWED_SIZES.map((n) => `${n}px`));
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 120 }), (n) => {
        const found = declarations(`.a { font-size: ${n}px; }`, ["font-size"]);
        expect(found.every((v) => allowed.has(v))).toBe(ALLOWED_SIZES.includes(n));
      }),
      { numRuns: 120 },
    );
  });
  it("every font-family names only a steering-file typeface or a generic fallback", () => {
    const steering = read(join(siteRoot, "..", ".kiro", "steering", "site-design-system.md"));
    const block = /<!-- font-allowlist:start -->([\s\S]*?)<!-- font-allowlist:end -->/.exec(steering)?.[1] ?? "";
    const allowed = new Set([...Array.from(block.matchAll(/^\s*-\s+(.+?)\s*$/gm), (m) => m[1] ?? ""), "monospace", "sans-serif", "serif"]);
    expect(allowed.size).toBeGreaterThan(5);
    for (const file of cssFiles) {
      const names = declarations(withoutTokenBlock(file), ["font-family"])
        .flatMap((v) => v.split(",").map((n) => n.trim().replace(/^["']|["']$/g, "")))
        .filter((n) => !/^(inherit|initial|unset)$/.test(n));
      expect({ file: rel(file), bad: names.filter((n) => !allowed.has(n)) }).toEqual({ file: rel(file), bad: [] });
    }
  });
});
