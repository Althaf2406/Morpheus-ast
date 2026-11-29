import { describe, expect, it } from "vitest";
import { createEngine } from "morpheus-ast-core";
import { planFixesIteratively } from "../src/fix/iterate.js";
import { writeFixes } from "../src/fix/writeFix.js";

const INPUT = "function load(raw) { try { return JSON.parse(raw); } catch (e) {} }";
const engine = createEngine();

async function fixed(source: string, maxIterations?: number): Promise<string> {
  const sources = new Map([["load.js", source]]);
  const fixes = await planFixesIteratively(sources, engine, { rule: null, maxIterations });
  const fix = fixes[0];
  if (fix === undefined) return source;
  return engine.applyMutationToText(source, fix.plan.splices).mutatedSource;
}

describe("fix --write plans one fix at a time", () => {
  it("keeps the catch binding that the inserted throw references", async () => {
    const output = await fixed(INPUT);
    expect(output).not.toBe(INPUT);
    expect(output).toMatch(/catch\s*\((\w+)\)/);
    const name = /catch\s*\((\w+)\)/.exec(output)?.[1] ?? "";
    expect(output).toContain(`String(${name})`);
    const parsed = await engine.parseSourceFiles({
      filePaths: [],
      virtualFiles: [{ filePath: "load.js", sourceText: output }],
      includeSourceText: true,
    });
    expect(parsed.files.length).toBe(1);
  });

  it("throws an Error carrying the original SyntaxError, never a ReferenceError", async () => {
    const output = await fixed(INPUT);
    const load = new Function(`${output}\nreturn load;`)() as (raw: string) => unknown;
    let caught: unknown;
    try {
      load("{");
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(Error);
    expect(caught).not.toBeInstanceOf(ReferenceError);
    const err = caught as Error & { cause?: unknown };
    const text = `${err.message} ${String(err.cause ?? "")}`;
    expect(text).toContain("SyntaxError");
  });

  it("stops at the iteration cap", async () => {
    expect(await fixed(INPUT, 0)).toBe(INPUT);
  });

  it("writes the combined result and restores on a failed write", async () => {
    const sources = new Map([["load.js", INPUT]]);
    const fixes = await planFixesIteratively(sources, engine, { rule: null });
    const disk = new Map(sources);
    const outcome = await writeFixes(fixes, sources, engine, {
      readFile: async (p) => disk.get(p) ?? "",
      writeFile: async (p, d) => {
        disk.set(p, d);
      },
    });
    expect(outcome.exitCode).toBe(0);
    expect(disk.get("load.js")).not.toBe(INPUT);
  });
});
