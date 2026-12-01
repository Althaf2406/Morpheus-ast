// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { isAllowedSiteCoreImport } from "../../scripts/site-import-rule.mjs";
/**
 * Feature: landing-core-story, Property 8: The boundary allowance (R9) is scoped to site test files
 * and to two import paths
 *
 * Validates: Requirements 4.6
 */
const NUM_RUNS = 200;
const seg = fc.stringMatching(/^[a-z][a-z0-9_-]{0,8}$/);
const dirs = fc.array(seg, { maxLength: 3 });
const join = (parts: readonly string[], file: string): string => [...parts, file].join("/");
/** Paths matching site/**\/*.test.ts. */
const testPath = fc.tuple(dirs, seg).map(([d, n]) => join(["site", ...d], `${n}.test.ts`));
/** Paths that must never be allowed: wrong extension, wrong root or a non-test name. */
const otherPath = fc.oneof(
  fc.tuple(dirs, seg).map(([d, n]) => join(["site", ...d], `${n}.ts`)),
  fc.tuple(dirs, seg).map(([d, n]) => join(["site", ...d], `${n}.tsx`)),
  fc.tuple(dirs, seg).map(([d, n]) => join(["site", ...d], `${n}.test.tsx`)),
  fc.tuple(dirs, seg).map(([d, n]) => join(["site", ...d], `${n}.spec.ts`)),
  fc.tuple(dirs, seg).map(([d, n]) => join(["site", ...d], `${n}.test.ts.bak`)),
  fc.tuple(dirs, seg).map(([d, n]) => join(["apps", ...d], `${n}.test.ts`)),
  fc.tuple(dirs, seg).map(([d, n]) => join(["packages", ...d], `${n}.test.ts`)),
  fc.tuple(dirs, seg).map(([d, n]) => join(["xsite", ...d], `${n}.test.ts`)),
  seg.map((n) => `${n}.test.ts`),
);
const CORE = "packages/morpheus-ast-core";
const prefix = fc.constantFrom("", "../", "../../", "../../../").map((up) => `${up}${CORE}`);
const ext = fc.constantFrom("", ".js", ".ts");
/** The bare entry, the bare contracts entry, and src/index or src/contracts under any prefix. */
const allowedSpec = fc.oneof(
  fc.constantFrom("morpheus-ast-core", "morpheus-ast-core/contracts"),
  fc.tuple(prefix, fc.constantFrom("index", "contracts"), ext).map(([p, f, e]) => `${p}/src/${f}${e}`),
);
/** Internal modules, near-miss names and unrelated packages. */
const disallowedSpec = fc.oneof(
  fc.tuple(prefix, fc.constantFrom("mutator", "parser", "analyzer", "engine"), seg).map(([p, d, n]) => `${p}/src/${d}/${n}`),
  fc.tuple(prefix, seg).map(([p, n]) => `${p}/src/${n}`).filter((s) => !/\/src\/(index|contracts)$/.test(s)),
  fc.tuple(prefix, fc.constantFrom("indexer", "index.json", "contracts-v2", "index/x")).map(([p, f]) => `${p}/src/${f}`),
  fc.tuple(prefix, fc.constantFrom("index", "contracts")).map(([p, f]) => `${p}/dist/${f}`),
  fc.constantFrom("morpheus-ast-core/internal", "morpheus-ast-core/src/mutator/x", "morpheus-ast-core-extra", "react"),
);
describe("Property 8: R9 allows only site test files importing the two public paths", () => {
  it("allows every (site test file, public path) pair", () => {
    fc.assert(
      fc.property(testPath, allowedSpec, (path, spec) => {
        expect(isAllowedSiteCoreImport(path, spec), `${path} -> ${spec}`).toBe(true);
      }),
      { numRuns: NUM_RUNS },
    );
  });
  it("rejects a site test file importing any other core path", () => {
    fc.assert(
      fc.property(testPath, disallowedSpec, (path, spec) => {
        expect(isAllowedSiteCoreImport(path, spec), `${path} -> ${spec}`).toBe(false);
      }),
      { numRuns: NUM_RUNS },
    );
  });
  it("rejects every non-test or non-site file, even for public paths", () => {
    fc.assert(
      fc.property(otherPath, fc.oneof(allowedSpec, disallowedSpec), (path, spec) => {
        expect(isAllowedSiteCoreImport(path, spec), `${path} -> ${spec}`).toBe(false);
      }),
      { numRuns: NUM_RUNS },
    );
  });
  it("matches an independent oracle over arbitrary (path, specifier) pairs", () => {
    const oracle = (p: boolean, s: boolean): boolean => p && s;
    const tagged = fc.oneof(
      testPath.map((v) => ({ v, ok: true })),
      otherPath.map((v) => ({ v, ok: false })),
    );
    const taggedSpec = fc.oneof(
      allowedSpec.map((v) => ({ v, ok: true })),
      disallowedSpec.map((v) => ({ v, ok: false })),
    );
    fc.assert(
      fc.property(tagged, taggedSpec, (p, s) => {
        expect(isAllowedSiteCoreImport(p.v, s.v)).toBe(oracle(p.ok, s.ok));
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
