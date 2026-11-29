import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createEngine } from "morpheus-ast-core";
import type { MorpheusASTEngine, SecurityScanResult } from "morpheus-ast-core";
import { CliUsageError } from "../src/cli/errors.js";
import { runBugfix, selectFinding } from "../src/bugfix/runBugfix.js";
import { idMatches } from "../src/scan/labels.js";
import { runScan } from "../src/scan/runScan.js";
import type { RunScanOptions } from "../src/scan/runScan.js";
import type { ScanTarget } from "../src/target/classify.js";
const OPTIONS: RunScanOptions = { maxFiles: 60, githubToken: undefined };

function finding(id: string, functionId: string | null = null, filePath = "src/a.ts"): SecurityScanResult {
  return {
    findingId: id,
    severity: "HIGH",
    category: "VULNERABILITY",
    title: "t",
    description: "d",
    filePath,
    range: { filePath, startLine: 1, startColumn: 0, endLine: 1, endColumn: 1, startIndex: 0, endIndex: 1 },
    functionId,
    sourceScanner: "INTERNAL",
    cweId: null,
    cvssScore: null,
  };
}

describe("selectFinding", () => {
  it("Feature: morpheus-cli, Property 17: finds the unique match or names the id", () => {
    // **Validates: Requirements 9.3, 9.4**
    const arb = fc.record({
      ids: fc.uniqueArray(fc.stringMatching(/^[A-Za-z0-9_-]{1,12}$/), { maxLength: 8 }),
      probe: fc.stringMatching(/^[A-Za-z0-9_-]{1,12}$/),
    });
    fc.assert(
      fc.property(arb, ({ ids, probe }) => {
        const findings = ids.map((id) => finding(id));
        const byPrefix = ids.filter((id) => idMatches(id, probe));
        if (ids.includes(probe)) {
          expect(selectFinding(findings, probe).findingId).toBe(probe);
        } else if (byPrefix.length === 1) {
          expect(selectFinding(findings, probe).findingId).toBe(byPrefix[0]);
        } else {
          expect(() => selectFinding(findings, probe)).toThrow(CliUsageError);
          expect(() => selectFinding(findings, probe)).toThrow(probe);
        }
      }),
      { numRuns: 100 },
    );
  });
});

describe("runBugfix", () => {
  let dir: string;
  let target: ScanTarget;
  let engine: MorpheusASTEngine;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-01-01T00:00:00Z") });
    dir = await mkdtemp(join(tmpdir(), "morpheus-bugfix-"));
    await writeFile(
      join(dir, "a.ts"),
      "export function inner(): number { return 1; }\nexport function outer(): number { return inner(); }\n",
    );
    target = { kind: "local", path: dir };
    const base = createEngine();
    const fnId = (await runScan(target, base, OPTIONS)).graph.functions[0]?.id ?? null;
    engine = { ...base, runSecurityScan: async () => [finding("F-1", fnId)] } as MorpheusASTEngine;
  });

  afterEach(async () => {
    vi.useRealTimers();
    await rm(dir, { recursive: true, force: true });
  });

  async function expectedMarkdown(): Promise<string> {
    const run = await runScan(target, engine, OPTIONS);
    const fnId = run.findings[0]?.functionId ?? "";
    const fault = await engine.injectFault(
      { targetFunctionId: fnId, faultType: "UNCAUGHT_EXCEPTION" },
      run.graph,
    );
    return engine.generateBugfixMarkdown(engine.generateBugfixSpec(fault, run.graph));
  }

  it("Feature: morpheus-cli, Property 23: writes exactly the Core's rendering (-o path)", async () => {
    // **Validates: Requirements 12.1, 12.2**
    const out = join(dir, "custom", "spec.md");
    const writes: { path: string; text: string }[] = [];
    const result = await runBugfix("F-1", target, out, engine, OPTIONS, async (path, text) => {
      writes.push({ path, text });
    });
    expect(result.path).toBe(out);
    expect(writes).toHaveLength(1);
    expect(writes[0]?.path).toBe(out);
    expect(writes[0]?.text).toBe(await expectedMarkdown());
  });

  it("writes the markdown to disk verbatim with the real file writer", async () => {
    const out = join(dir, "out.md");
    await runBugfix("F-1", target, out, engine, OPTIONS);
    expect(await readFile(out, "utf8")).toBe(await expectedMarkdown());
  });

  it("uses a zero-blast-radius stand-in when the finding has no function", async () => {
    const noFn = {
      ...engine,
      runSecurityScan: async () => [finding("F-2", null)],
    } as MorpheusASTEngine;
    const writes: string[] = [];
    await runBugfix("F-2", target, "bugfix.md", noFn, OPTIONS, async (_p, text) => {
      writes.push(text);
    });
    expect(writes[0]).toBeTruthy();
  });

  it("passes the default output path through unchanged (Req 12.3)", async () => {
    const paths: string[] = [];
    await runBugfix("F-1", target, "bugfix.md", engine, OPTIONS, async (path) => {
      paths.push(path);
    });
    expect(paths).toEqual(["bugfix.md"]);
  });

  it("fails naming the id when no finding matches, writing nothing (Req 9.4)", async () => {
    const writes: string[] = [];
    const failure = runBugfix("NOPE", target, "bugfix.md", engine, OPTIONS, async (path) => {
      writes.push(path);
    });
    await expect(failure).rejects.toBeInstanceOf(CliUsageError);
    await expect(failure).rejects.toThrow("NOPE");
    expect(writes).toEqual([]);
  });

  it("maps a write failure to CliUsageError naming path and reason (Req 12.5)", async () => {
    const failure = runBugfix("F-1", target, "/nope/bugfix.md", engine, OPTIONS, async () => {
      throw new Error("EACCES: denied");
    });
    await expect(failure).rejects.toBeInstanceOf(CliUsageError);
    await expect(failure).rejects.toThrow(/\/nope\/bugfix\.md.*EACCES: denied/);
  });
});
