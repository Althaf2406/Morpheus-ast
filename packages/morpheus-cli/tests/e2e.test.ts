import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createEngine } from "morpheus-ast-core";

const entry = join(dirname(fileURLToPath(import.meta.url)), "..", "dist", "index.js");
const built = existsSync(entry);

interface Finding {
  readonly findingId: string;
  readonly category: string;
  readonly severity: string;
}
interface Report {
  readonly schemaVersion: number;
  readonly summary: { readonly filesAnalyzed: number; readonly functions: number };
  readonly findings: readonly Finding[];
}

let dir = "";

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "morpheus-e2e-"));
  for (const file of createEngine().getSampleRepository().files) {
    const target = join(dir, file.filePath);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.sourceText);
  }
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

function run(...args: string[]): { status: number | null; stdout: string; stderr: string } {
  const { status, stdout, stderr } = spawnSync(process.execPath, [entry, ...args], {
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1", GITHUB_TOKEN: "" },
  });
  return { status, stdout, stderr };
}

function scanJson(): Report {
  const result = run("scan", dir, "--json");
  expect(result.status).toBe(0);
  return JSON.parse(result.stdout) as Report;
}

describe.skipIf(!built)("end-to-end: scan the core sample repository (dist/index.js)", () => {
  it("human scan exits cleanly and reports findings", () => {
    const result = run("scan", dir);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout).not.toContain("\u001b[");
    expect(result.stdout).toContain("Top 5 riskiest functions");
  });

  it("--json scan analyzes every sample file and reports findings", () => {
    const report = scanJson();
    const expected = createEngine().getSampleRepository().files.length;
    expect(report.schemaVersion).toBe(1);
    expect(report.summary.filesAnalyzed).toBe(expected);
    expect(report.summary.functions).toBeGreaterThan(0);
    expect(report.findings.length).toBeGreaterThan(0);
    for (const f of report.findings) expect(f.category.length).toBeGreaterThan(0);
  });

  it("--fail-on critical exits 1 when a critical finding exists, 0 otherwise", () => {
    const hasCritical = scanJson().findings.some((f) => f.severity === "CRITICAL");
    expect(run("scan", dir, "--fail-on", "critical").status).toBe(hasCritical ? 1 : 0);
  });
});

describe.skipIf(!built)("determinism: findingId stability", () => {
  it("two scans of the same source yield identical findingId lists in order", () => {
    const first = scanJson().findings.map((f) => f.findingId);
    const second = scanJson().findings.map((f) => f.findingId);
    expect(first.length).toBeGreaterThan(0);
    expect(second).toEqual(first);
  });

  it("two --json scans are byte-identical", () => {
    const a = run("scan", dir, "--json").stdout;
    const b = run("scan", dir, "--json").stdout;
    expect(b).toBe(a);
  });

  it("the CLI reports the Core's own findingIds", async () => {
    const engine = createEngine();
    const files = engine.getSampleRepository().files;
    const parsed = await engine.parseSourceFiles({
      filePaths: [],
      virtualFiles: files,
      includeSourceText: true,
    });
    const coreIds = (await engine.runSecurityScan(parsed.files)).map((f) => f.findingId);
    expect(coreIds.length).toBeGreaterThan(0);
    const cliIds = new Set(scanJson().findings.map((f) => f.findingId));
    for (const id of coreIds) expect(cliIds.has(id)).toBe(true);
  });
});
