import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createEngine } from "morpheus-ast-core";
import type { MorpheusASTEngine } from "morpheus-ast-core";
import { writeFixes } from "../src/fix/writeFix.js";
import type { WriteFs } from "../src/fix/writeFix.js";
import type { FileFix } from "../src/fix/planAll.js";

// **Validates: Requirements 11.4, 11.5, 11.6, 14.7**
// Feature: morpheus-cli, Property 21

const CONTENTS = ["alpha\r\nbeta\n", "gamma é\nδelta\n", "epsilon\n", "zeta\u0000\nη\n"];
type Stage = "read" | "apply" | "write";

let dir = "";
let paths: string[] = [];
let sources: Map<string, string>;
let fixes: FileFix[];

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "morpheus-rollback-"));
  paths = CONTENTS.map((_, i) => join(dir, `f${i}.ts`));
  for (const [i, p] of paths.entries()) await writeFile(p, CONTENTS[i] ?? "");
  sources = new Map(paths.map((p, i) => [p, CONTENTS[i] ?? ""]));
  fixes = paths.map((filePath) => ({
    filePath,
    plan: {
      splices: [{ filePath, startIndex: 0, endIndex: 1, replacement: "X", description: "test" }],
    },
  }));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function bytesOf(p: string): Promise<Buffer> {
  return readFile(p);
}

function realFs(failRestoreOf: ReadonlySet<string>, failWriteOf: string | null, failReadOf: string | null): WriteFs {
  const written = new Set<string>();
  return {
    readFile: async (p) => {
      if (p === failReadOf) throw new Error("injected read failure");
      return readFile(p, "utf8");
    },
    writeFile: async (p, data) => {
      if (p === failWriteOf && !written.has(p)) {
        written.add(p);
        throw new Error("injected write failure");
      }
      if (written.has(p) && failRestoreOf.has(p)) throw new Error("injected restore failure");
      written.add(p);
      await writeFile(p, data);
    },
  };
}

function engineFailingApplyAt(index: number | null): MorpheusASTEngine {
  const real = createEngine();
  let calls = 0;
  return {
    ...real,
    applyMutationToText: (source, splices) => {
      if (calls++ === index) throw new Error("injected apply failure");
      return real.applyMutationToText(source, splices);
    },
  } as MorpheusASTEngine;
}

describe("fix --write rollback", () => {
  for (const stage of ["read", "apply", "write"] as const satisfies readonly Stage[]) {
    for (const index of CONTENTS.keys()) {
      it(`restores every file byte-for-byte after a ${stage} failure at file ${index}`, async () => {
        const target = paths[index] ?? "";
        const fs = realFs(new Set(), stage === "write" ? target : null, stage === "read" ? target : null);
        const engine = engineFailingApplyAt(stage === "apply" ? index : null);
        const outcome = await writeFixes(fixes, sources, engine, fs);

        expect(outcome.exitCode).toBe(2);
        expect(outcome.failure?.filePath).toBe(target);
        expect(outcome.failure?.message).toContain("injected");
        expect(outcome.restoreFailures).toEqual([]);
        for (const earlier of paths.slice(0, index)) expect(outcome.restored).toContain(earlier);
        for (const [i, p] of paths.entries()) {
          expect((await bytesOf(p)).equals(Buffer.from(CONTENTS[i] ?? "", "utf8"))).toBe(true);
        }
      });
    }
  }

  it("reports a file whose own restore fails and still exits 2", async () => {
    const [first, second, third] = paths;
    const fs = realFs(new Set([first ?? ""]), third ?? "", null);
    const outcome = await writeFixes(fixes, sources, createEngine(), fs);

    expect(outcome.exitCode).toBe(2);
    expect(outcome.failure?.filePath).toBe(third);
    expect(outcome.restoreFailures.map((r) => r.filePath)).toEqual([first]);
    expect(outcome.restoreFailures[0]?.message).toContain("injected restore failure");
    expect(outcome.restored).toContain(second);
    expect(await readFile(second ?? "", "utf8")).toBe(CONTENTS[1]);
  });
});
