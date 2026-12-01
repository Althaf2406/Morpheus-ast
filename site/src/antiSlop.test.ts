// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Static anti-slop guards for the site package.
// Validates: Requirements 8.2, 11.1, 11.3, 13.1, 13.7

const siteRoot = fileURLToPath(new URL("..", import.meta.url));
const SKIP_DIRS = new Set(["node_modules", "dist", "public"]);

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const rel = (p: string): string => relative(siteRoot, p).split("\\").join("/");
const read = (p: string): string => readFileSync(p, "utf8");

const srcFiles = walk(join(siteRoot, "src"));
const isTest = (p: string): boolean => /\.test\.tsx?$/.test(p) || p.includes("__tests__");
const tsSources = srcFiles.filter((p) => /\.tsx?$/.test(p) && !isTest(p));
const cssFiles = srcFiles.filter((p) => p.endsWith(".css"));

const lineCount = (text: string): number =>
  text === "" ? 0 : text.replace(/\n$/, "").split("\n").length;

describe("anti-slop static guards", () => {
  it("finds the files it is meant to scan", () => {
    expect(tsSources.length).toBeGreaterThan(0);
    expect(cssFiles.length).toBeGreaterThan(0);
  });

  it("uses no loose any type in non-test TS/TSX sources", () => {
    const word = "an" + "y";
    const pattern = new RegExp(`(:\\s*|<|\\bas\\s+|\\|\\s*|,\\s*)${word}\\b(\\[\\])?\\s*[;,)>=|\\]]`);
    const offenders = tsSources.filter((p) =>
      read(p)
        .split("\n")
        .some((line) => !/^\s*(\/\/|\*|\/\*)/.test(line) && pattern.test(line)),
    );
    expect(offenders.map(rel)).toEqual([]);
  });

  it("uses no backdrop-filter in site CSS", () => {
    const offenders = cssFiles.filter((p) => /backdrop-filter/i.test(read(p)));
    expect(offenders.map(rel)).toEqual([]);
  });

  it("uses no gradient backgrounds in site CSS", () => {
    const offenders = cssFiles.filter((p) =>
      /(linear|radial|conic)-gradient\s*\(/i.test(read(p)),
    );
    expect(offenders.map(rel)).toEqual([]);
  });

  it("contains no placeholder Lorem ipsum text", () => {
    const files = [
      ...srcFiles.filter((p) => !p.endsWith("antiSlop.test.ts")),
      join(siteRoot, "index.html"),
    ];
    const offenders = files.filter((p) => /lorem\s+ipsum/i.test(read(p)));
    expect(offenders.map(rel)).toEqual([]);
  });

  it("declares a prefers-reduced-motion block in site.css", () => {
    const css = read(join(siteRoot, "src", "site.css"));
    expect(css).toMatch(/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{/);
  });

  it("declares exactly one prefers-reduced-motion block in site.css", () => {
    const css = read(join(siteRoot, "src", "site.css"));
    const blocks = css.match(/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/g) ?? [];
    expect(blocks).toHaveLength(1);
  });
  it("walks the nested component CSS files it is meant to guard", () => {
    const names = cssFiles.map((p) => p.split("/").pop());
    for (const n of ["specimenDiagram.css", "specimenChips.css", "bodiesSection.css", "bodyVideo.css", "cliBand.css", "hero.css", "footer.css"]) expect(names).toContain(n);
  });
  it("keeps every hand-written site file at most 150 lines", () => {
    const files = [
      ...srcFiles,
      ...walk(join(siteRoot, "scripts")),
      join(siteRoot, "index.html"),
    ];
    const tooLong = files
      .map((p) => ({ file: rel(p), lines: lineCount(read(p)) }))
      .filter((f) => f.lines > 150);
    expect(tooLong).toEqual([]);
  });
});
