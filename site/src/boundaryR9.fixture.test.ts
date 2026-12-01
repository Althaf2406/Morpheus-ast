// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
/**
 * Feature: landing-core-story, Property 8 (fixture tree): R9 through scripts/check-boundaries.mjs
 * with BOUNDARY_ROOT pointing at a temporary tree.
 *
 * Validates: Requirements 4.6
 */
const checker = resolve(__dirname, "..", "..", "scripts", "check-boundaries.mjs");
const CORE = "packages/morpheus-ast-core";
const dirsToClean: string[] = [];
/** Built by joining so this file's own text never looks like a core import to the checker. */
const importOf = (spec: string): string => ["import { x } ", "from", ` "${spec}";\n`].join("");
function makeTree(files: Readonly<Record<string, string>>): string {
  const root = mkdtempSync(join(tmpdir(), "r9-"));
  dirsToClean.push(root);
  const all = { [`${CORE}/package.json`]: "{}", ...files };
  for (const [path, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}
function runChecker(root: string): { status: number | null; output: string } {
  const result = spawnSync(process.execPath, [checker], {
    env: { ...process.env, BOUNDARY_ROOT: root },
    encoding: "utf8",
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}
afterEach(() => {
  for (const dir of dirsToClean.splice(0)) rmSync(dir, { recursive: true, force: true });
});
describe("R9 fixture tree", () => {
  it("rejects a non-test site file importing the core", () => {
    const root = makeTree({ "site/src/leak.ts": importOf(`../../${CORE}/src/index`) });
    const { status, output } = runChecker(root);
    expect(status).toBe(1);
    expect(output).toContain("R9 site/src/leak.ts:1");
  });
  it("rejects a site tsx test importing the core", () => {
    const root = makeTree({ "site/src/a.test.tsx": importOf(`../../${CORE}/src/index`) });
    expect(runChecker(root).status).toBe(1);
  });
  it("accepts a site test importing src/index and src/contracts", () => {
    const root = makeTree({
      "site/src/ok.test.ts": importOf(`../../${CORE}/src/index`),
      "site/src/deep/ok2.test.ts": importOf(`../../../${CORE}/src/contracts`),
    });
    const { status, output } = runChecker(root);
    expect(output).toContain("lint:boundaries OK");
    expect(status).toBe(0);
  });
  it("rejects a site test importing an internal core path", () => {
    const root = makeTree({ "site/src/bad.test.ts": importOf(`../../${CORE}/src/mutator/splice`) });
    const { status, output } = runChecker(root);
    expect(status).toBe(1);
    expect(output).toContain("R9 site/src/bad.test.ts:1");
  });
  it("passes on the real repository", () => {
    const out = execFileSync(process.execPath, [checker], { encoding: "utf8" });
    expect(out).toContain("lint:boundaries OK");
  });
});
