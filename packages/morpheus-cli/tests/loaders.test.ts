import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createEngine } from "morpheus-ast-core";
import type { MorpheusASTEngine } from "morpheus-ast-core";
import { CliUsageError } from "../src/cli/errors.js";
import { loadLocalTarget } from "../src/loading/localLoader.js";
import { loadRemoteTarget } from "../src/loading/remoteLoader.js";

const engine: MorpheusASTEngine = createEngine();
let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "morpheus-loaders-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function writeSources(count: number): Promise<void> {
  for (let i = 0; i < count; i += 1) {
    const name = `m${String(i).padStart(3, "0")}.ts`;
    await writeFile(join(dir, name), `export const v${i} = ${i};\n`);
  }
}

describe("loadLocalTarget", () => {
  it("rejects a nonexistent root naming the path (Req 4.8)", async () => {
    const missing = join(dir, "does-not-exist");
    const failure = loadLocalTarget(missing, engine);
    await expect(failure).rejects.toBeInstanceOf(CliUsageError);
    await expect(failure).rejects.toThrow(missing);
  });

  it("rejects a directory with no eligible files (Req 4.9)", async () => {
    await writeFile(join(dir, "notes.md"), "# notes\n");
    await mkdir(join(dir, "node_modules"));
    await writeFile(join(dir, "node_modules", "dep.ts"), "export const d = 1;\n");
    const failure = loadLocalTarget(dir, engine);
    await expect(failure).rejects.toBeInstanceOf(CliUsageError);
    await expect(failure).rejects.toThrow(/no analyzable files/i);
  });

  it("limits to --max-files smaller than the eligible count (Req 4.6, 4.7)", async () => {
    await writeSources(5);
    const result = await loadLocalTarget(dir, engine, 2);
    expect(result.files).toHaveLength(2);
    const excess = result.skipped.filter((s) => s.reason === "limit exceeded");
    expect(excess).toHaveLength(3);
    expect(result.summary.loadedCount).toBe(2);
    expect(result.summary.skippedCount).toBe(result.skipped.length);
  });

  it("loads every file when --max-files exceeds the eligible count (Req 4.6)", async () => {
    await writeSources(3);
    const result = await loadLocalTarget(dir, engine, 500);
    expect(result.files).toHaveLength(3);
    expect(result.skipped).toHaveLength(0);
  });

  it("raises the cap above the default of 60 (Req 4.5, 4.6)", async () => {
    await writeSources(65);
    const byDefault = await loadLocalTarget(dir, engine);
    expect(byDefault.files).toHaveLength(60);
    expect(byDefault.skipped.filter((s) => s.reason === "limit exceeded")).toHaveLength(5);
    const raised = await loadLocalTarget(dir, engine, 100);
    expect(raised.files).toHaveLength(65);
    expect(raised.skipped.filter((s) => s.reason === "limit exceeded")).toHaveLength(0);
  });
});

function statusFetch(status: number): typeof fetch {
  return () => Promise.resolve(new Response("{}", { status }));
}

function failingFetch(): typeof fetch {
  return () => Promise.reject(new Error("socket hang up"));
}

describe("loadRemoteTarget", () => {
  it("rate limit without a token mentions GITHUB_TOKEN (Req 5.7)", async () => {
    const failure = loadRemoteTarget("octo/repo", undefined, engine, statusFetch(403));
    await expect(failure).rejects.toBeInstanceOf(CliUsageError);
    await expect(failure).rejects.toThrow(/unauthenticated rate limit.*GITHUB_TOKEN/);
  });

  it("rate limit with a token omits the token and the unauthenticated hint (Req 5.8)", async () => {
    const token = "ghp_secretvalue123";
    const failure = loadRemoteTarget("octo/repo", token, engine, statusFetch(429));
    await expect(failure).rejects.toThrow(/rate limit reached/i);
    await expect(failure).rejects.not.toThrow(/GITHUB_TOKEN/);
    await expect(failure).rejects.not.toThrow(token);
  });

  it("not-found surfaces the engine's reason (Req 5.9)", async () => {
    const failure = loadRemoteTarget("octo/repo", undefined, engine, statusFetch(404));
    await expect(failure).rejects.toBeInstanceOf(CliUsageError);
    await expect(failure).rejects.toThrow(/not found/i);
  });

  it("network failure surfaces the engine's reason (Req 5.9)", async () => {
    const failure = loadRemoteTarget("octo/repo", undefined, engine, failingFetch());
    await expect(failure).rejects.toBeInstanceOf(CliUsageError);
    await expect(failure).rejects.toThrow(/could not be reached/i);
  });

  it("format error surfaces the engine's reason (Req 5.9)", async () => {
    const failure = loadRemoteTarget("not a repo ref!!", undefined, engine, statusFetch(200));
    await expect(failure).rejects.toBeInstanceOf(CliUsageError);
  });
});
