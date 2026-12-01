import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Feature: landing-two-worlds, Property 12: Color literals never appear outside the token definition file
// **Validates: Requirements 11.6**

const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])/;
const FUNC = /\b(?:rgba?|hsla?)\s*\(/i;

export function hasColorLiteral(css: string): boolean {
  return HEX.test(css) || FUNC.test(css);
}

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** Removes every top-level `:root { ... }` block using brace matching. */
export function stripRootBlocks(css: string): string {
  let out = "";
  let i = 0;
  while (i < css.length) {
    const start = css.indexOf(":root", i);
    if (start === -1) {
      out += css.slice(i);
      break;
    }
    out += css.slice(i, start);
    const open = css.indexOf("{", start);
    if (open === -1) break;
    let depth = 1;
    let j = open + 1;
    while (j < css.length && depth > 0) {
      if (css[j] === "{") depth += 1;
      else if (css[j] === "}") depth -= 1;
      j += 1;
    }
    i = j;
  }
  return out;
}

function cssFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === "node_modules" ? [] : cssFiles(full);
    return name.endsWith(".css") ? [full] : [];
  });
}

const SRC = __dirname;

describe("Property 12: color literals only in the :root token block", () => {
  it("no CSS under site/src has a color literal outside site.css :root", () => {
    const files = cssFiles(SRC);
    expect(files.length).toBeGreaterThan(1);
    const offenders = files.filter((file) => {
      const raw = stripComments(readFileSync(file, "utf8"));
      const body = file === join(SRC, "site.css") ? stripRootBlocks(raw) : raw;
      return hasColorLiteral(body);
    });
    expect(offenders).toEqual([]);
  });

  it("scan reaches the nested component CSS files (recursive, not a fixed list)", () => {
    const names = cssFiles(SRC).map((f) => f.split("/").pop());
    for (const n of ["specimenDiagram.css", "specimenChips.css", "bodiesSection.css", "bodyVideo.css", "cliBand.css", "hero.css", "footer.css"]) expect(names).toContain(n);
  });
  it("site.css :root block does define color tokens (scan is meaningful)", () => {
    const raw = readFileSync(join(SRC, "site.css"), "utf8");
    expect(hasColorLiteral(raw)).toBe(true);
    expect(hasColorLiteral(stripRootBlocks(raw))).toBe(false);
  });

  const hexDigit = fc.constantFrom(..."0123456789abcdefABCDEF".split(""));
  const hexLiteral = fc
    .constantFrom(3, 4, 6, 8)
    .chain((n) => fc.array(hexDigit, { minLength: n, maxLength: n }))
    .map((d) => `#${d.join("")}`);
  const nums = fc.array(fc.integer({ min: 0, max: 255 }), { minLength: 3, maxLength: 4 });
  const funcLiteral = fc
    .tuple(fc.constantFrom("rgb", "rgba", "hsl", "hsla", "RGB"), nums)
    .map(([fn, n]) => `${fn}(${n.join(", ")})`);
  const literal = fc.oneof(hexLiteral, funcLiteral);
  const safeText = fc
    .stringOf(fc.constantFrom(..."abcdxyz0123 :;.-_{}\n".split("")), { maxLength: 30 })
    .filter((s) => !s.includes("#"));
  const tokenUse = fc
    .stringOf(fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz-".split("")), { minLength: 1, maxLength: 12 })
    .map((n) => `var(--${n})`);

  it("matcher flags any CSS embedding a generated color literal", () => {
    fc.assert(
      fc.property(safeText, literal, safeText, (pre, lit, post) => {
        expect(hasColorLiteral(`${pre} color: ${lit}; ${post}`)).toBe(true);
      }),
      { numRuns: 200 },
    );
  });

  it("matcher accepts CSS that only uses var(--token) and plain text", () => {
    fc.assert(
      fc.property(safeText, tokenUse, safeText, (pre, tok, post) => {
        expect(hasColorLiteral(`${pre} color: ${tok}; ${post}`)).toBe(false);
      }),
      { numRuns: 200 },
    );
  });

  it("stripRootBlocks removes literals inside :root and keeps the rest", () => {
    fc.assert(
      fc.property(literal, tokenUse, (lit, tok) => {
        const css = `:root { --a: ${lit}; }\n.x { color: ${tok}; }`;
        expect(hasColorLiteral(css)).toBe(true);
        expect(hasColorLiteral(stripRootBlocks(css))).toBe(false);
        expect(stripRootBlocks(css)).toContain(tok);
      }),
      { numRuns: 200 },
    );
  });
});
