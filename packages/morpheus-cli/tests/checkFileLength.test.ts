import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = resolve(dirname(fileURLToPath(import.meta.url)), "../../../scripts/check-file-length.mjs");
const LIMIT = 150;

let root = "";

function put(relPath: string, lineCount: number): void {
  const full = join(root, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, "x\n".repeat(lineCount));
}

function check(): { status: number | null; output: string } {
  const r = spawnSync(process.execPath, [script], {
    env: { ...process.env, LENGTH_ROOT: root },
    encoding: "utf8",
  });
  return { status: r.status, output: r.stdout + r.stderr };
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "length-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

interface Spec {
  top: string;
  dirs: string[];
  ext: string;
  lines: number;
}

const SCANNED_TOPS = ["packages", "apps", "site"];
const SKIPPED_DIRS = ["node_modules", "dist", "__tests__", "tests", ".turbo", ".git"];

/** Independent statement of the in-scope rule, written from the property text. */
function isViolation(s: Spec): boolean {
  const inScope =
    SCANNED_TOPS.includes(s.top) &&
    !s.dirs.some((d) => SKIPPED_DIRS.includes(d)) &&
    /\.tsx?$/.test(s.ext) &&
    !/\.test\.[^./]+$/.test(s.ext);
  return inScope && s.lines > LIMIT;
}

const specArb: fc.Arbitrary<Spec> = fc.record({
  top: fc.constantFrom("packages", "apps", "site", "docs", "scripts"),
  dirs: fc.array(fc.constantFrom("src", "lib", ...SKIPPED_DIRS), { maxLength: 2 }),
  ext: fc.constantFrom(".ts", ".tsx", ".js", ".jsx", ".md", ".d.ts", ".test.ts", ".test.tsx", ".test.js", ".spec.ts"),
  lines: fc.constantFrom(0, 1, 149, 150, 151, 300),
});

function relPathOf(s: Spec, index: number): string {
  return [s.top, ...s.dirs, `f${index}${s.ext}`].join("/");
}

describe("check-file-length on the real repo", () => {
  it("exits 0: every in-scope source file is within the limit", () => {
    const env = { ...process.env };
    delete env.LENGTH_ROOT;
    const r = spawnSync(process.execPath, [script], { env, encoding: "utf8" });
    expect(r.stdout + r.stderr).toContain("lint:length OK");
    expect(r.status).toBe(0);
  }, 60_000);
});

describe("check-file-length scan scope", () => {
  it("passes a clean tree", () => {
    put("packages/a/src/ok.ts", LIMIT);
    const r = check();
    expect(r.status).toBe(0);
    expect(r.output).toContain("lint:length OK");
  });

  it("flags a 151-line file and prints its path", () => {
    put("apps/a/src/big.tsx", LIMIT + 1);
    const r = check();
    expect(r.status).toBe(1);
    expect(r.output).toContain("apps/a/src/big.tsx: 151 lines");
  });

  /** **Validates: Requirements 6.2, 6.3, 6.4, 6.5, 6.6** */
  it("Property 2: reports a file if and only if it is in scope and over the limit", () => {
    fc.assert(
      fc.property(fc.array(specArb, { minLength: 1, maxLength: 8 }), (specs) => {
        rmSync(root, { recursive: true, force: true });
        mkdirSync(root, { recursive: true });
        const expected = new Set<string>();
        specs.forEach((s, i) => {
          const rel = relPathOf(s, i);
          put(rel, s.lines);
          if (isViolation(s)) expected.add(rel);
        });
        const r = check();
        const reported = new Set(
          r.output
            .split("\n")
            .map((line) => /^ {2}(.+): \d+ lines$/.exec(line)?.[1])
            .filter((p): p is string => p !== undefined),
        );
        expect(reported).toEqual(expected);
        expect(r.status).toBe(expected.size > 0 ? 1 : 0);
      }),
      { numRuns: 40 },
    );
  }, 60_000);
});
