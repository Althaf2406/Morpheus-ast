import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = resolve(dirname(fileURLToPath(import.meta.url)), "../../../scripts/check-boundaries.mjs");

/** Builds an import line without writing the literal pattern in this file. */
const importLine = (spec: string): string => ["import", "{ x }", "from", JSON.stringify(spec)].join(" ") + ";\n";

let root = "";

function put(relPath: string, text: string): void {
  const full = join(root, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
}

function check(): { status: number | null; output: string } {
  const r = spawnSync(process.execPath, [script], {
    env: { ...process.env, BOUNDARY_ROOT: root },
    encoding: "utf8",
  });
  return { status: r.status, output: r.stdout + r.stderr };
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "boundaries-"));
  put("packages/morpheus-ast-core/package.json", JSON.stringify({ name: "morpheus-ast-core" }));
  put("packages/morpheus-ast-core/src/index.ts", "export const a = 1;\n");
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("check-boundaries CLI rules", () => {
  it("passes a clean tree", () => {
    put("packages/morpheus-cli/src/a.ts", importLine("morpheus-ast-core"));
    expect(check().status).toBe(0);
  });

  it("R6: flags a CLI import of an internal core module", () => {
    put("packages/morpheus-cli/src/a.ts", importLine("morpheus-ast-core/src/parser/x"));
    const r = check();
    expect(r.status).toBe(1);
    expect(r.output).toContain("R6");
  });

  it("R6: allows contracts and the public entry", () => {
    put("packages/morpheus-cli/src/a.ts", importLine("morpheus-ast-core/contracts"));
    put("packages/morpheus-cli/src/b.ts", importLine("../../morpheus-ast-core/src/contracts.js"));
    put("packages/morpheus-cli/src/c.ts", importLine("../../morpheus-ast-core/src/index.js"));
    expect(check().status).toBe(0);
  });

  it("R7: flags a core import of the CLI", () => {
    put("packages/morpheus-ast-core/src/b.ts", importLine("morpheus-cli"));
    const r = check();
    expect(r.status).toBe(1);
    expect(r.output).toContain("R7");
  });

  it("R7: flags a relative core import into the CLI package", () => {
    put("packages/morpheus-ast-core/src/b.ts", importLine("../../morpheus-cli/src/index.js"));
    expect(check().output).toContain("R7");
  });

  it("R8: flags the any type in CLI source", () => {
    put("packages/morpheus-cli/src/a.ts", "export const v: " + "any" + " = 1;\n");
    const r = check();
    expect(r.status).toBe(1);
    expect(r.output).toContain("R8");
  });

  it("R5: still flags application vocabulary in core comments", () => {
    put("packages/morpheus-ast-core/src/b.ts", "// a " + "dungeon" + " note\nexport const b = 2;\n");
    const r = check();
    expect(r.status).toBe(1);
    expect(r.output).toContain("R5");
  });
});
