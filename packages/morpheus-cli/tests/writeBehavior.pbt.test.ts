import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { createEngine } from "morpheus-ast-core";
import type { SpliceRange } from "morpheus-ast-core";
import { writeFixes } from "../src/fix/writeFix.js";
import type { WriteFs } from "../src/fix/writeFix.js";
import type { FileFix } from "../src/fix/planAll.js";

const engine = createEngine();
const SOURCE = "abcdefgh\nijklmnop\n";

/** In-memory file system seeded with `disk`; records writes. */
function memoryFs(disk: Map<string, string>): WriteFs {
  return {
    readFile: async (p) => disk.get(p) ?? "",
    writeFile: async (p, data) => {
      disk.set(p, data);
    },
  };
}

function fixOf(filePath: string, splices: readonly SpliceRange[]): FileFix {
  return { filePath, plan: { splices } };
}

describe("writeFixes write behavior", () => {
  it("Feature: morpheus-cli, Property 20: fingerprints differ exactly when text changed", async () => {
    // **Validates: Requirements 11.2**
    // The engine rejects zero splices, so "no change" is a splice that rewrites its own text.
    const splice = fc
      .record({ start: fc.integer({ min: 0, max: 7 }), len: fc.integer({ min: 1, max: 4 }) })
      .map(({ start, len }): SpliceRange => ({
        startIndex: start,
        endIndex: start + len,
        replacement: "#".repeat(len + 1),
        filePath: "a.ts",
        description: "d",
      }));
    await fc.assert(
      fc.asyncProperty(fc.boolean(), splice, async (noop, s) => {
        const disk = new Map([["a.ts", SOURCE]]);
        const sources = new Map([["a.ts", SOURCE]]);
        const outcome = await writeFixes(
          [fixOf("a.ts", [noop ? { ...s, replacement: SOURCE.slice(s.startIndex, s.endIndex) } : s])],
          sources,
          engine,
          memoryFs(disk)
        );
        expect(outcome.exitCode).toBe(0);
        expect(outcome.written).toHaveLength(1);
        const [w] = outcome.written;
        expect(w?.before).toBe(await engine.fingerprintText(SOURCE));
        expect(w?.after).toBe(await engine.fingerprintText(disk.get("a.ts") ?? ""));
        expect(w?.before === w?.after).toBe(noop);
        expect(disk.get("a.ts") === SOURCE).toBe(noop);
      }),
      { numRuns: 100 }
    );
  });

  it("Feature: morpheus-cli, Property 22: changed files are skipped, others still written", async () => {
    // **Validates: Requirements 11.7**
    await fc.assert(
      fc.asyncProperty(fc.array(fc.boolean(), { minLength: 1, maxLength: 8 }), async (changed) => {
        const disk = new Map<string, string>();
        const sources = new Map<string, string>();
        const fixes: FileFix[] = [];
        changed.forEach((isChanged, i) => {
          const path = `f${i}.ts`;
          sources.set(path, SOURCE);
          disk.set(path, isChanged ? `${SOURCE}// edited\n` : SOURCE);
          fixes.push(fixOf(path, [{ startIndex: 0, endIndex: 1, replacement: "X", filePath: path, description: "d" }]));
        });
        const edited = new Map(disk);
        const outcome = await writeFixes(fixes, sources, engine, memoryFs(disk));
        const stale = changed.flatMap((c, i) => (c ? [`f${i}.ts`] : []));
        const fresh = changed.flatMap((c, i) => (c ? [] : [`f${i}.ts`]));
        expect(outcome.failure).toBeNull();
        expect(outcome.exitCode).toBe(0);
        expect([...outcome.skippedStale].sort()).toEqual(stale);
        expect(outcome.written.map((w) => w.filePath).sort()).toEqual(fresh);
        for (const p of stale) expect(disk.get(p)).toBe(edited.get(p));
        for (const p of fresh) expect(disk.get(p)).toBe(`X${SOURCE.slice(1)}`);
      }),
      { numRuns: 100 }
    );
  });
});
