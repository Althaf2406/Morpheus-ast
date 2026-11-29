import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { mkdtemp, mkdir, readFile, rm, stat, writeFile, utimes } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createEngine } from "morpheus-ast-core";
import type { MorpheusASTEngine, SecurityScanResult } from "morpheus-ast-core";
import { planAllFixes } from "../src/fix/planAll.js";
import { renderDryRun, NO_FIXES_MESSAGE } from "../src/fix/dryRun.js";

const SOURCE = "aaaa\nbbbb\n";

function finding(id: string, filePath: string): SecurityScanResult {
  return {
    findingId: id,
    severity: "HIGH",
    category: "VULNERABILITY",
    title: "t",
    description: "d",
    filePath,
    range: { filePath, startLine: 1, startColumn: 0, endLine: 1, endColumn: 1, startIndex: 0, endIndex: 1 },
    functionId: null,
    sourceScanner: "INTERNAL",
    cweId: null,
    cvssScore: null,
  };
}

/** Real engine whose planRemediation yields a one-character splice for chosen ids. */
function engineWithPlans(fixable: ReadonlySet<string>): MorpheusASTEngine {
  return {
    ...createEngine(),
    planRemediation: (f) =>
      fixable.has(f.findingId)
        ? { splices: [{ startIndex: 0, endIndex: 1, replacement: "X" }] }
        : null,
  } as MorpheusASTEngine;
}

describe("dry run", () => {
  it("Feature: morpheus-cli, Property 18: diffs match findings with a plan", () => {
    // **Validates: Requirements 10.1, 10.3, 10.5**
    const arb = fc.array(
      fc.record({ file: fc.integer({ min: 0, max: 3 }), fix: fc.boolean() }),
      { maxLength: 10 }
    );
    fc.assert(
      fc.property(arb, (seeds) => {
        const findings = seeds.map((s, i) => finding(`F${i}`, `src/f${s.file}.ts`));
        const fixable = new Set(seeds.flatMap((s, i) => (s.fix ? [`F${i}`] : [])));
        const sources = new Map(findings.map((f) => [f.filePath, SOURCE]));
        const engine = engineWithPlans(fixable);
        const fixes = planAllFixes(findings, sources, engine);
        const { text, fixCount } = renderDryRun(fixes, sources, engine);
        const expected = new Set(
          findings.filter((f) => fixable.has(f.findingId)).map((f) => f.filePath)
        );
        expect(fixCount).toBe(expected.size);
        for (const path of new Set(findings.map((f) => f.filePath))) {
          expect(text.includes(`--- a/${path}`)).toBe(expected.has(path));
        }
        if (expected.size === 0) expect(text).toBe(NO_FIXES_MESSAGE);
        else expect(text).toContain(`${expected.size} fix(es) would be applied`);
      }),
      { numRuns: 100 }
    );
  });

  it("Feature: morpheus-cli, Property 19: dry run leaves files untouched", async () => {
    // **Validates: Requirements 10.2, 14.6**
    const arb = fc.array(fc.stringMatching(/^[a-z]{4,12}\n[a-z]{0,8}\n$/), {
      minLength: 1,
      maxLength: 4,
    });
    await fc.assert(
      fc.asyncProperty(arb, async (contents) => {
        const dir = await mkdtemp(join(tmpdir(), "morpheus-dry-"));
        try {
          const old = new Date(1_600_000_000_000);
          const paths = contents.map((_, i) => join(dir, `src/f${i}.ts`));
          for (const [i, p] of paths.entries()) {
            await mkdir(dirname(p), { recursive: true });
            await writeFile(p, contents[i] ?? "");
            await utimes(p, old, old);
          }
          const before = await Promise.all(paths.map((p) => stat(p)));
          const findings = paths.map((p, i) => finding(`F${i}`, p));
          const sources = new Map(paths.map((p, i) => [p, contents[i] ?? ""]));
          const engine = engineWithPlans(new Set(findings.map((f) => f.findingId)));
          const { fixCount } = renderDryRun(planAllFixes(findings, sources, engine), sources, engine);
          expect(fixCount).toBe(paths.length);
          for (const [i, p] of paths.entries()) {
            expect(await readFile(p, "utf8")).toBe(contents[i]);
            expect((await stat(p)).mtimeMs).toBe(before[i]?.mtimeMs);
          }
        } finally {
          await rm(dir, { recursive: true, force: true });
        }
      }),
      { numRuns: 15 }
    );
  });
});
