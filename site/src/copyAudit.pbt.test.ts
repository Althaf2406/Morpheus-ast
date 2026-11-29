import { describe, expect, it } from "vitest";
import * as fc from "fast-check";

const BANNED_WORDS = ["revolutionary", "seamless", "cutting-edge", "unleash"] as const;

/** Returns every banned word found in `text`, case-insensitively. */
function findBannedWords(text: string): string[] {
  const lower = text.toLowerCase();
  return BANNED_WORDS.filter((word) => lower.includes(word));
}

// Component sources only. Test files are excluded because they name the words.
const sources = import.meta.glob<string>(
  [
    "./App.tsx",
    "./components/*.tsx",
    "./components/**/*.ts",
    "!./**/*.test.ts",
    "!./**/*.test.tsx",
    "!./**/__tests__/**",
  ],
  { query: "?raw", import: "default", eager: true },
);

const casingArb = (word: string): fc.Arbitrary<string> =>
  fc
    .array(fc.boolean(), { minLength: word.length, maxLength: word.length })
    .map((flags) =>
      word
        .split("")
        .map((ch, i) => (flags[i] ? ch.toUpperCase() : ch))
        .join(""),
    );

describe("copy audit", () => {
  it("scans at least one component source and none are test files", () => {
    const paths = Object.keys(sources);
    expect(paths.length).toBeGreaterThan(0);
    expect(paths.some((p) => p.includes("App.tsx"))).toBe(true);
    expect(paths.filter((p) => /\.test\.|__tests__/.test(p))).toEqual([]);
  });

  // Feature: landing-two-worlds, Property 10: Rendered copy never contains banned words
  // **Validates: Requirements 11.4**
  it("Property 10: no component source contains a banned word", () => {
    const entries = Object.entries(sources);
    fc.assert(
      fc.property(fc.constantFrom(...entries), ([path, text]) => {
        expect({ path, found: findBannedWords(text) }).toEqual({ path, found: [] });
      }),
      { numRuns: Math.max(100, entries.length * 4) },
    );
    for (const [path, text] of entries) {
      expect({ path, found: findBannedWords(text) }).toEqual({ path, found: [] });
    }
  });

  // Feature: landing-two-worlds, Property 10: Rendered copy never contains banned words
  // **Validates: Requirements 11.4**
  it("Property 10 (matcher): detects any casing of a banned word embedded in text", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...BANNED_WORDS).chain((w) => fc.tuple(fc.constant(w), casingArb(w))),
        fc.string(),
        fc.string(),
        ([word, cased], prefix, suffix) => {
          expect(findBannedWords(`${prefix}${cased}${suffix}`)).toContain(word);
        },
      ),
      { numRuns: 200 },
    );
  });

  // Feature: landing-two-worlds, Property 10: Rendered copy never contains banned words
  // **Validates: Requirements 11.4**
  it("Property 10 (matcher): reports nothing for strings built without banned words", () => {
    const independent = /revolutionary|seamless|cutting-edge|unleash/i;
    fc.assert(
      fc.property(fc.string().filter((s) => !independent.test(s)), (text) => {
        expect(findBannedWords(text)).toEqual([]);
      }),
      { numRuns: 200 },
    );
  });
});
