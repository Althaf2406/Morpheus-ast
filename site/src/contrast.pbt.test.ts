import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import css from "./site.css?raw";
import { contrastRatio } from "./components/__tests__/contrast";

// Feature: landing-two-worlds, Property 7: Design-token color pairs always meet their contrast threshold
// **Validates: Requirements 9.3**

const hexColor = fc
  .tuple(fc.integer({ min: 0, max: 255 }), fc.integer({ min: 0, max: 255 }), fc.integer({ min: 0, max: 255 }))
  .map(([r, g, b]) => "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join(""));

function rootTokens(source: string): Map<string, string> {
  const block = /:root\s*\{([^}]*)\}/.exec(source);
  const tokens = new Map<string, string>();
  if (!block) return tokens;
  for (const m of block[1].matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    tokens.set(m[1], m[2]);
  }
  return tokens;
}

const tokens = rootTokens(css);
const BODY = 4.5;
const BOUNDARY = 3;

type Pair = { fg: string; bg: string; min: number };

function pairsFor(world: "serious" | "gothic"): Pair[] {
  const backgrounds = [`--${world}-bg`, `--${world}-panel`];
  const pairs: Pair[] = [];
  for (const bg of backgrounds) {
    for (const fg of ["text", "muted", "accent"]) {
      pairs.push({ fg: `--${world}-${fg}`, bg, min: BODY });
    }
    pairs.push({ fg: `--${world}-edge`, bg, min: BOUNDARY });
    pairs.push({ fg: "--focus", bg, min: BOUNDARY });
  }
  return pairs;
}

const specimenPairs: Pair[] = [
  { fg: "--ember", bg: "--serious-bg", min: BODY },
  { fg: "--ember", bg: "--serious-panel", min: BODY },
  { fg: "--gothic-bg", bg: "--ember", min: BODY },
  { fg: "--tag-yellow", bg: "--tag-black", min: BODY },
  { fg: "--tag-yellow", bg: "--serious-bg", min: BODY },
  { fg: "--serious-edge", bg: "--gothic-bg", min: BOUNDARY },
  // Body chips: NECRO iron plaque (bone text, iron edge and rivets, ember bar), CLI terminal chip
  { fg: "--gothic-text", bg: "--gothic-bg", min: BODY },
  { fg: "--gothic-edge", bg: "--gothic-bg", min: BOUNDARY },
  { fg: "--ember", bg: "--gothic-bg", min: BOUNDARY },
  { fg: "--serious-accent", bg: "--serious-panel", min: BODY },
  // Specimen code and diff text directly on the page background (panels have no fill)
  { fg: "--gothic-accent", bg: "--serious-bg", min: BODY },
  { fg: "--serious-text", bg: "--serious-bg", min: BODY },
  { fg: "--serious-edge", bg: "--serious-bg", min: BOUNDARY },
  // CLI band (cliBand.css): text, label, prompt on its panel background
  { fg: "--serious-text", bg: "--serious-panel", min: BODY },
  { fg: "--serious-muted", bg: "--serious-panel", min: BODY },
  { fg: "--serious-accent", bg: "--serious-panel", min: BODY },
  // Hero primary CTA and footer link/text
  { fg: "--serious-bg", bg: "--serious-accent", min: BODY },
  { fg: "--serious-muted", bg: "--serious-bg", min: BODY },
  { fg: "--serious-accent", bg: "--serious-bg", min: BODY },
];
const declaredPairs: Pair[] = [...pairsFor("serious"), ...pairsFor("gothic"), ...specimenPairs];

describe("contrastRatio helper", () => {
  it("is symmetric and within 1..21 for any colors", () => {
    fc.assert(
      fc.property(hexColor, hexColor, (a, b) => {
        const r = contrastRatio(a, b);
        expect(r).toBeCloseTo(contrastRatio(b, a), 10);
        expect(r).toBeGreaterThanOrEqual(1);
        expect(r).toBeLessThanOrEqual(21 + 1e-9);
      }),
      { numRuns: 100 },
    );
  });

  it("returns 1 for identical colors", () => {
    fc.assert(
      fc.property(hexColor, (c) => {
        expect(contrastRatio(c, c)).toBeCloseTo(1, 10);
      }),
      { numRuns: 100 },
    );
  });

  it("returns 21 for black against white", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 10);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 10);
  });
});

describe("Property 7: design-token pairs meet their contrast threshold", () => {
  it("declares every color token used by the pair tables", () => {
    for (const { fg, bg } of declaredPairs) {
      expect(tokens.has(fg), `${fg} missing from :root`).toBe(true);
      expect(tokens.has(bg), `${bg} missing from :root`).toBe(true);
    }
  });

  it("every declared pair meets its threshold", () => {
    fc.assert(
      fc.property(fc.constantFrom(...declaredPairs), ({ fg, bg, min }) => {
        const ratio = contrastRatio(tokens.get(fg) ?? "", tokens.get(bg) ?? "");
        expect(ratio, `${fg} on ${bg}`).toBeGreaterThanOrEqual(min);
      }),
      { numRuns: 100 },
    );
  });
});
