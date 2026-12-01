/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import steering from "../../.kiro/steering/site-design-system.md?raw";

const cssFiles = import.meta.glob<string>("./**/*.css", {
  query: "?raw",
  import: "default",
  eager: true,
});

const GENERICS: readonly string[] = ["monospace", "sans-serif", "serif"];
const CSS_WIDE: readonly string[] = ["inherit", "initial", "unset"];

function parseAllowlist(md: string): string[] {
  const start = md.indexOf("<!-- font-allowlist:start -->");
  const end = md.indexOf("<!-- font-allowlist:end -->");
  if (start < 0 || end < start) return [];
  return md
    .slice(start + "<!-- font-allowlist:start -->".length, end)
    .split("\n")
    .map((line) => /^\s*-\s+(.+?)\s*$/.exec(line))
    .flatMap((m) => (m ? [m[1]] : []));
}

function extractFamilies(css: string): string[] {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const names: string[] = [];
  for (const m of clean.matchAll(/(?<![\w-])font-family\s*:\s*([^;}]*)/gi)) {
    for (const part of m[1].split(",")) {
      const name = part.trim().replace(/^(["'])(.*)\1$/, "$2").trim();
      if (name) names.push(name);
    }
  }
  return names;
}

function violations(css: string, allow: readonly string[]): string[] {
  return extractFamilies(css).filter(
    (n) => !allow.includes(n) && !GENERICS.includes(n) && !CSS_WIDE.includes(n.toLowerCase()),
  );
}

const allowlist = parseAllowlist(steering);

const nameArb = fc
  .stringMatching(/^[A-Z][A-Za-z0-9]{0,11}( [A-Z][A-Za-z0-9]{0,11}){0,2}$/)
  .filter((s) => !GENERICS.includes(s) && !CSS_WIDE.includes(s.toLowerCase()));
const quoteArb = fc.constantFrom('"', "'", "");
const genericArb = fc.constantFrom(...GENERICS);

describe("font allowlist", () => {
  it("steering file lists the four expected typefaces", () => {
    expect(allowlist).toEqual(["Barlow Condensed", "Cinzel", "Fraunces", "IBM Plex Sans", "IBM Plex Mono"]);
  });

  it("finds at least one font-family declaration in the site CSS", () => {
    const total = Object.values(cssFiles).reduce((n, css) => n + extractFamilies(css).length, 0);
    expect(total).toBeGreaterThan(0);
  });

  it("glob reaches the nested component CSS files (recursive, not a fixed list)", () => {
    const names = Object.keys(cssFiles).map((f) => f.split("/").pop());
    for (const n of ["specimenDiagram.css", "specimenChips.css", "bodiesSection.css", "bodyVideo.css", "cliBand.css", "hero.css", "footer.css"]) expect(names).toContain(n);
  });
  it("every site CSS font-family names only allowlisted families or generic fallbacks", () => {
    for (const [file, css] of Object.entries(cssFiles)) {
      expect({ file, bad: violations(css, allowlist) }).toEqual({ file, bad: [] });
    }
  });

  // Feature: landing-two-worlds, Property 11: Font families are always drawn from the steering file's allowlist
  // **Validates: Requirements 11.5**
  it("Property 11: parser extracts exactly the declared families and flags only non-allowlisted ones", () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(nameArb, { minLength: 1, maxLength: 5 }),
        fc.array(fc.tuple(nameArb, quoteArb, genericArb), { minLength: 1, maxLength: 5 }),
        fc.boolean(),
        (allow, decls, withComment) => {
          const md = `intro\n<!-- font-allowlist:start -->\n${allow
            .map((n) => `- ${n}`)
            .join("\n")}\n<!-- font-allowlist:end -->\n- Not Listed`;
          expect(parseAllowlist(md)).toEqual(allow);

          const css = decls
            .map(
              ([n, q, g], i) =>
                `.c${i} {\n  ${withComment ? "/* font-family: Ghost Font; */" : ""}\n  font-family: ${q}${n}${q}, ${g};\n}`,
            )
            .join("\n");
          const expected = decls.flatMap(([n, , g]) => [n, g]);
          expect(extractFamilies(css)).toEqual(expected);

          const bad = decls.map(([n]) => n).filter((n) => !allow.includes(n));
          expect(violations(css, allow)).toEqual(bad);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("Property 11: arbitrary text never makes the parser throw, and generics are never flagged", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (junk) => {
        expect(() => extractFamilies(junk)).not.toThrow();
        expect(violations(`a{font-family: ${GENERICS.join(", ")};}`, [])).toEqual([]);
      }),
      { numRuns: 100 },
    );
  });
});
