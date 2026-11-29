import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createEngine } from "morpheus-ast-core";
import { runBugfixCommand } from "../src/commands/bugfix.js";
import { runFixCommand } from "../src/commands/fix.js";
import { runScanCommand } from "../src/commands/scan.js";
import type { CommandContext } from "../src/commands/context.js";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function tmp(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "morpheus-cmd-"));
  dirs.push(dir);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
}

function ctx(argv: string[]): CommandContext & { outs: string[]; errs: string[] } {
  const outs: string[] = [];
  const errs: string[] = [];
  return {
    engine: createEngine(),
    argv,
    env: {},
    out: (l) => outs.push(l),
    err: (l) => errs.push(l),
    outs,
    errs,
  };
}

describe("commands", () => {
  it("fix on a remote target exits 2 before loading", async () => {
    const c = ctx(["no-such-owner-xyz/no-such-repo-xyz"]);
    expect(await runFixCommand(c)).toBe(2);
    expect(c.errs.join("\n")).toContain("local path");
  });

  it("fix with no fixes exits 0", async () => {
    const dir = tmp({ "a.ts": "export function a(): number {\n  return 1;\n}\n" });
    const c = ctx([dir]);
    expect(await runFixCommand(c)).toBe(0);
    expect(c.outs.join("\n")).toContain("No deterministic fixes");
  });

  it("scan --json prints one document and exits 0", async () => {
    const dir = tmp({ "a.ts": "export function a(): number {\n  return 1;\n}\n" });
    const c = ctx([dir, "--json"]);
    expect(await runScanCommand(c)).toBe(0);
    expect(c.outs).toHaveLength(1);
    expect(() => JSON.parse(c.outs[0] ?? "")).not.toThrow();
  });

  it("scan on a missing path and bugfix with unknown id exit 2", async () => {
    expect(await runScanCommand(ctx(["/no/such/path/xyz"]))).toBe(2);
    const dir = tmp({ "a.ts": "export const x = 1;\n" });
    expect(await runBugfixCommand(ctx(["nope", dir]))).toBe(2);
  });
});
