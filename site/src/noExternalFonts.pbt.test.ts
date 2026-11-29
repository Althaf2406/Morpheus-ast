import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Feature: landing-two-worlds, Property 13: No source file ever references an external font host
// **Validates: Requirements 12.2**

const KNOWN_HOSTS = /(?:fonts\.googleapis\.com|fonts\.gstatic\.com|typekit\.net|use\.typekit|fonts\.bunny\.net|use\.fontawesome\.com)/i;
const EXTERNAL = String.raw`(?:https?:)?\/\/`;
const CSS_REF = new RegExp(
  String.raw`@import\s+(?:url\(\s*)?["']?\s*${EXTERNAL}|url\(\s*["']?\s*${EXTERNAL}`,
  "i",
);
const LINK_TAG = /<link\b[^>]*>/gi;
const FONT_REL = /\brel\s*=\s*["']?[^"'>]*\b(?:stylesheet|preload|preconnect|dns-prefetch|prefetch)\b/i;
const EXTERNAL_HREF = new RegExp(String.raw`\bhref\s*=\s*["']?\s*${EXTERNAL}`, "i");

/** True when the source loads a font or stylesheet from an external host. */
export function referencesExternalFontHost(source: string): boolean {
  if (KNOWN_HOSTS.test(source)) return true;
  if (CSS_REF.test(source)) return true;
  const links = source.match(LINK_TAG) ?? [];
  return links.some((tag) => FONT_REL.test(tag) && EXTERNAL_HREF.test(tag));
}

const here = dirname(fileURLToPath(import.meta.url));
const siteRoot = join(here, "..");
const SKIP = new Set(["node_modules", "dist"]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return SKIP.has(name) ? [] : sourceFiles(full);
    return name.endsWith(".css") || name.endsWith(".html") ? [full] : [];
  });
}

const host = fc.stringMatching(/^[a-z][a-z0-9-]{0,12}(\.[a-z]{2,5}){1,2}$/);
const path = fc.stringMatching(/^\/[a-z0-9/_.?=&-]{0,30}$/);
const scheme = fc.constantFrom("https://", "http://", "//");
const quote = fc.constantFrom("", "'", '"');
const noise = fc.stringMatching(/^[a-z0-9 .{};:\n-]{0,20}$/);

describe("Property 13: no external font host in site sources", () => {
  it("no HTML or CSS file under site/ references an external font host", () => {
    const files = sourceFiles(siteRoot);
    expect(files.length).toBeGreaterThan(0);
    const offenders = files.filter((f) => referencesExternalFontHost(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("flags every known font host in any context", () => {
    const known = fc.constantFrom("fonts.googleapis.com", "fonts.gstatic.com", "use.typekit.net");
    fc.assert(
      fc.property(noise, scheme, known, path, noise, (a, s, h, p, b) => {
        expect(referencesExternalFontHost(`${a}${s}${h}${p}${b}`)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("flags @import and url() of any external host", () => {
    fc.assert(
      fc.property(host, path, scheme, quote, fc.boolean(), (h, p, s, q, imp) => {
        const css = imp ? `@import ${q}${s}${h}${p}${q};` : `@font-face{src:url(${q}${s}${h}${p}${q})}`;
        expect(referencesExternalFontHost(css)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("flags external stylesheet/preconnect link tags", () => {
    const rel = fc.constantFrom("stylesheet", "preload", "preconnect", "dns-prefetch");
    fc.assert(
      fc.property(rel, host, scheme, (r, h, s) => {
        expect(referencesExternalFontHost(`<link rel="${r}" href="${s}${h}/x">`)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("accepts local references and plain anchors", () => {
    fc.assert(
      fc.property(host, path, (h, p) => {
        const ok = `@font-face{src:url("/fonts/a.woff2")} @import "./b.css"; <link rel="icon" href="/f.svg"><a href="https://${h}${p}">x</a>`;
        fc.pre(!KNOWN_HOSTS.test(h));
        expect(referencesExternalFontHost(ok)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});
