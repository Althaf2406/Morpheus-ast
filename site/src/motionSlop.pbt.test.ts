// @vitest-environment node
import { join } from "node:path";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { cssFiles, declarations, isTestFile, read, rel, rootTokens, siteRoot, srcFiles, stripComments } from "./staticFiles";
/**
 * Feature: landing-core-story, Property 13: No transition or animation exceeds 400ms
 * Feature: landing-core-story, Property 14: Anti-slop patterns are absent from all site files
 *
 * Validates: Requirements 11.1, 13.5, 13.6
 */
const MAX_MS = 400;
const TIME = /(?<![\w.-])(\d*\.?\d+)(ms|s)\b/g;
const tokens = rootTokens(read(join(siteRoot, "src", "site.css")));
const toMs = (n: string, unit: string): number => Number(n) * (unit === "s" ? 1000 : 1);
/** Every duration in a declaration value, with var(--token) references resolved from :root. */
function durationsMs(value: string, defs: ReadonlyMap<string, string>): number[] {
  const resolved = value.replace(/var\((--[\w-]+)\)/g, (_, name: string) => defs.get(name) ?? "");
  return Array.from(resolved.matchAll(TIME), (m) => toMs(m[1] ?? "0", m[2] ?? "ms"));
}
const MOTION_PROPS = ["transition", "transition-duration", "animation", "animation-duration"];
const tooSlow = (css: string, defs: ReadonlyMap<string, string>): number[] =>
  declarations(css, MOTION_PROPS).flatMap((v) => durationsMs(v, defs)).filter((ms) => ms > MAX_MS);
describe("Property 13: no transition or animation exceeds 400ms", () => {
  it("every --dur token is at most 400ms", () => {
    const durs = Array.from(tokens).filter(([k]) => k.startsWith("--dur-"));
    expect(durs.length).toBeGreaterThan(1);
    for (const [name, value] of durs) {
      expect({ name, over: durationsMs(value, tokens).filter((ms) => ms > MAX_MS) }).toEqual({ name, over: [] });
    }
  });
  it("no transition or animation declaration in site CSS exceeds 400ms after resolving tokens", () => {
    for (const file of cssFiles) {
      expect({ file: rel(file), over: tooSlow(stripComments(read(file)), tokens) }).toEqual({ file: rel(file), over: [] });
    }
  });
  it("the checker flags exactly the durations above 400ms, in ms and s, longhand and shorthand", () => {
    const unit = fc.constantFrom("ms", "s");
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2000 }), unit, fc.constantFrom(...MOTION_PROPS), (ms, u, prop) => {
        const text = u === "s" ? `${ms / 1000}s` : `${ms}ms`;
        const css = `.a { ${prop}: ${prop.includes("duration") ? "" : "opacity "}${text} ease; }`;
        expect(tooSlow(css, new Map()).length).toBe(ms > MAX_MS ? 1 : 0);
      }),
      { numRuns: 200 },
    );
  });
  it("resolves a token reference before comparing", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1000 }), (ms) => {
        const defs = new Map([["--dur-x", `${ms}ms`]]);
        expect(tooSlow(".a { transition: opacity var(--dur-x) ease; }", defs).length).toBe(ms > MAX_MS ? 1 : 0);
      }),
      { numRuns: 100 },
    );
  });
});
const GRADIENT = /(?:linear|radial|conic|repeating-linear|repeating-radial)-gradient\s*\(/i;
const BACKDROP = /backdrop-filter/i;
const EMOJI = /\p{Extended_Pictographic}/u;
const PHRASE = new RegExp(["two", "worlds"].join("\\s+"), "i");
const slopIn = (text: string): string[] =>
  [GRADIENT, BACKDROP, EMOJI, PHRASE].flatMap((re, i) => (re.test(text) ? [["gradient", "backdrop-filter", "emoji", "phrase"][i] ?? ""] : []));
describe("Property 14: anti-slop patterns are absent", () => {
  const shipped = [...srcFiles.filter((p) => !isTestFile(p)), join(siteRoot, "index.html")];
  it("no gradient, backdrop-filter, emoji or retired phrase in any shipped site file", () => {
    expect(shipped.length).toBeGreaterThan(20);
    for (const file of shipped) expect({ file: rel(file), slop: slopIn(read(file)) }).toEqual({ file: rel(file), slop: [] });
  });
  it("the detector flags each pattern wherever it is embedded", () => {
    const pad = fc.string({ maxLength: 12 }).filter((s) => !EMOJI.test(s) && !PHRASE.test(s) && !GRADIENT.test(s));
    const bad = fc.constantFrom("linear-gradient(red, blue)", "radial-gradient(red, blue)", "backdrop-filter: blur(4px)", "🔥", "🚀", "Two worlds", "TWO  WORLDS");
    fc.assert(
      fc.property(pad, bad, pad, (a, b, c) => {
        expect(slopIn(`${a}${b}${c}`).length).toBeGreaterThan(0);
        expect(slopIn(`${a}${c}`)).toEqual([]);
      }),
      { numRuns: 100 },
    );
  });
});
