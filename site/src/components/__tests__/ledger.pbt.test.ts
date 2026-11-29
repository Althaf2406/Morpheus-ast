import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { FEATURES } from "../BuiltWithKiro";

const WORDS = [
  "about",
  "approximately",
  "approx",
  "roughly",
  "around",
  "nearly",
  "almost",
  "over",
  "under",
  "best",
  "most",
  "greatest",
  "revolutionary",
  "seamless",
  "cutting-edge",
  "unleash",
  "ultimate",
  "unmatched",
  "leading",
  "countless",
  "hundreds",
  "thousands",
  "many",
  "several",
] as const;

const WORD_RE = new RegExp(`(?<![A-Za-z])(?:${WORDS.join("|")})(?![A-Za-z])`, "i");

/** True when the text uses approximate or superlative language. */
function isVague(text: string): boolean {
  return text.includes("~") || WORD_RE.test(text);
}

/** True when the text carries at least one exact integer and no decimals. */
function hasExactInteger(text: string): boolean {
  return /(?<![\d.])\d+(?![\d.]*\d)/.test(text) && !/\d[.,]\d/.test(text);
}

const filler = fc.stringMatching(/^[a-z ]{0,12}$/).filter((s) => !isVague(s));

describe("Ledger facts", () => {
  // Feature: landing-two-worlds, Property 5: Ledger facts never contain approximate or superlative language
  // **Validates: Requirements 6.5**
  it("Feature: landing-two-worlds, Property 5: Ledger facts never contain approximate or superlative language", () => {
    expect(FEATURES.length).toBeGreaterThan(0);
    for (const feature of FEATURES) {
      expect(isVague(feature.fact), feature.fact).toBe(false);
      expect(hasExactInteger(feature.fact), feature.fact).toBe(true);
    }

    // Matcher fuzz: any text containing a banned word or "~" is flagged.
    fc.assert(
      fc.property(filler, fc.constantFrom(...WORDS), filler, (pre, word, post) => {
        expect(isVague(`${pre} ${word} ${post}`)).toBe(true);
        expect(isVague(`${pre}~${post}`)).toBe(true);
      }),
      { numRuns: 100 },
    );

    // Matcher fuzz: plain "<integer> <words>" facts are accepted.
    fc.assert(
      fc.property(fc.nat({ max: 100000 }), filler, (n, text) => {
        const fact = `${n} ${text}`;
        expect(isVague(fact)).toBe(false);
        expect(hasExactInteger(fact)).toBe(true);
      }),
      { numRuns: 100 },
    );

    // Matcher fuzz: arbitrary strings never throw, and a flagged result implies a marker.
    fc.assert(
      fc.property(fc.string(), (s) => {
        const flagged = isVague(s);
        const marked = s.includes("~") || WORDS.some((w) => s.toLowerCase().includes(w));
        if (flagged) expect(marked).toBe(true);
      }),
      { numRuns: 200 },
    );
  });
});
