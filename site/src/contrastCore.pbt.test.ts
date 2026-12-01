// @vitest-environment node
import { join } from "node:path";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "./components/__tests__/contrast";
import { cssFiles, read, rootTokens, siteRoot, stripComments } from "./staticFiles";
/**
 * Feature: landing-core-story, Property 16: Token color pairs meet their contrast threshold
 *
 * Validates: Requirements 9.5, 12.2
 */
const BODY = 4.5;
const BOUNDARY = 3;
const tokens = rootTokens(read(join(siteRoot, "src", "site.css")));
const hex = (name: string): string => tokens.get(name) ?? "";
const ratio = (fg: string, bg: string): number => contrastRatio(hex(fg), hex(bg));
interface Pair {
  readonly fg: string;
  readonly bg: string;
  readonly min: number;
  readonly source: string;
}
const NEW_PAIRS: readonly Pair[] = [
  { fg: "--ember", bg: "--serious-bg", min: BODY, source: "ember text on page" },
  { fg: "--gothic-bg", bg: "--ember", min: BODY, source: "Necro Caption_CTA" },
  { fg: "--tag-yellow", bg: "--tag-black", min: BODY, source: "Infra Caption_CTA and chip" },
  { fg: "--tag-yellow", bg: "--serious-bg", min: BODY, source: "tag yellow on page" },
];
const VAR = /^var\((--[\w-]+)\)$/;
/** Pairs read from rules that set both `color` and `background` to tokens. */
const ruleBodies = cssFiles.flatMap((file) =>
  Array.from(stripComments(read(file)).matchAll(/([^{}]+)\{([^{}]*)\}/g), (m) => ({ selector: (m[1] ?? "").trim(), body: m[2] ?? "" })),
);
const derived: Pair[] = ruleBodies.flatMap(({ selector, body }) => {
  const fg = VAR.exec(/(?<![\w-])color\s*:\s*([^;]+)/.exec(body)?.[1]?.trim() ?? "")?.[1];
  const bg = VAR.exec(/(?<![\w-])background(?:-color)?\s*:\s*([^;]+)/.exec(body)?.[1]?.trim() ?? "")?.[1];
  return fg !== undefined && bg !== undefined && tokens.has(fg) && tokens.has(bg)
    ? [{ fg, bg, min: BODY, source: selector }]
    : [];
});
// Focus rings are outlines with a positive offset, so they sit on the surrounding surface, not the control fill.
const FOCUS_BACKGROUNDS = ["--serious-bg", "--serious-panel", "--gothic-bg"];
describe("Property 16: token color pairs meet their contrast threshold", () => {
  it("defines the new tokens as six-digit hex colors", () => {
    for (const name of ["--ember", "--tag-yellow", "--tag-black", "--focus"]) expect(hex(name)).toMatch(/^#[0-9a-f]{6}$/i);
  });
  it("every named new pair meets its threshold", () => {
    fc.assert(
      fc.property(fc.constantFrom(...NEW_PAIRS), ({ fg, bg, min, source }) => {
        expect(ratio(fg, bg), `${source}: ${fg} on ${bg}`).toBeGreaterThanOrEqual(min);
      }),
      { numRuns: 100 },
    );
  });
  it("every rule that sets both color and background to tokens meets 4.5:1", () => {
    expect(derived.length).toBeGreaterThan(8);
    fc.assert(
      fc.property(fc.constantFrom(...derived), ({ fg, bg, min, source }) => {
        expect(ratio(fg, bg), `${source}: ${fg} on ${bg}`).toBeGreaterThanOrEqual(min);
      }),
      { numRuns: 100 },
    );
  });
  it("the focus ring meets 3:1 against every background the page uses", () => {
    fc.assert(
      fc.property(fc.constantFrom(...FOCUS_BACKGROUNDS), (bg) => {
        expect(ratio("--focus", bg), `--focus on ${bg}`).toBeGreaterThanOrEqual(BOUNDARY);
      }),
      { numRuns: 100 },
    );
  });
});
