// @vitest-environment node
import { dirname, resolve, sep } from "node:path";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { read, rel, siteRoot, sourceFiles } from "./staticFiles";
/**
 * Feature: landing-core-story, Property 7: Non-test Landing_Page source files never import the core
 *
 * Validates: Requirements 4.7
 */
const CORE_DIR = resolve(siteRoot, "..", "packages", "morpheus-ast-core");
const CORE_NAME = "morpheus-ast-core";
const SPEC_RE = /(?:\bfrom\s+|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)["']([^"']+)["']/g;
function specifiersOf(source: string): string[] {
  return Array.from(source.matchAll(SPEC_RE), (m) => m[1] ?? "");
}
/** True when `spec`, imported from `fromFile`, names the core package or a path under its directory. */
function reachesCore(fromFile: string, spec: string): boolean {
  if (spec === CORE_NAME || spec.startsWith(`${CORE_NAME}/`)) return true;
  if (!spec.startsWith(".")) return false;
  const target = resolve(dirname(fromFile), spec);
  return target === CORE_DIR || target.startsWith(CORE_DIR + sep);
}
describe("Property 7: non-test site source files never import the core", () => {
  it("scans a meaningful set of non-test source files", () => {
    expect(sourceFiles.length).toBeGreaterThan(10);
    expect(sourceFiles.every((p) => !/\.test\.tsx?$/.test(p))).toBe(true);
  });
  it("no non-test file under site/src has a specifier that resolves into the core", () => {
    const offenders = sourceFiles.flatMap((file) =>
      specifiersOf(read(file)).filter((s) => reachesCore(file, s)).map((s) => `${rel(file)} -> ${s}`),
    );
    expect(offenders).toEqual([]);
  });
  const tail = fc.constantFrom("src/index", "src/contracts", "src/mutator/splice", "package.json", "");
  it("the detector flags every generated path into the core, from any file depth", () => {
    fc.assert(
      fc.property(fc.constantFrom("src", "src/components", "src/components/__tests__"), tail, (dir, t) => {
        const file = resolve(siteRoot, dir, "x.ts");
        const up = "../".repeat(dir.split("/").length + 1);
        expect(reachesCore(file, `${up}packages/${CORE_NAME}/${t}`.replace(/\/$/, ""))).toBe(true);
        expect(reachesCore(file, `${CORE_NAME}/${t}`)).toBe(true);
        expect(reachesCore(file, CORE_NAME)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });
  it("the detector accepts unrelated specifiers", () => {
    const other = fc.constantFrom("react", "./specimenData", "../urls", "../../apps/other", "vitest", "@fontsource/cinzel");
    fc.assert(
      fc.property(other, (spec) => {
        expect(reachesCore(resolve(siteRoot, "src", "x.ts"), spec)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
  it("extracts import, dynamic import and require specifiers", () => {
    const q = (s: string): string => `"${s}"`;
    const src = [`import a fr`, `om ${q("./a")};`, `const b = await import(${q("./b")});`, `require(${q("./c")});`].join("");
    expect(specifiersOf(src)).toEqual(["./a", "./b", "./c"]);
  });
});
