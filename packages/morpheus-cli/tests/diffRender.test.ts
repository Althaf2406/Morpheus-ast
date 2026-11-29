import { describe, it, expect } from "vitest";
import { createEngine } from "morpheus-ast-core";
import type { DiffHunk } from "morpheus-ast-core";
import { renderHunk } from "../src/fix/diffRender.js";
import { renderDryRun } from "../src/fix/dryRun.js";
import type { FileFix } from "../src/fix/planAll.js";

const hunk: DiffHunk = {
  beforeStartLine: 1, beforeLineCount: 5, afterStartLine: 1, afterLineCount: 5,
  lines: [
    { kind: "context", text: "start();", beforeLine: 1, afterLine: 1 },
    { kind: "reindent", text: "    a();", beforeText: "  a();", beforeLine: 2, afterLine: 2 },
    { kind: "reindent", text: "    b();", beforeText: "  b();", beforeLine: 3, afterLine: 3 },
    { kind: "removed", text: "old();", beforeLine: 4, afterLine: null },
    { kind: "added", text: "try {", beforeLine: null, afterLine: 4 },
  ],
};

describe("renderHunk", () => {
  it("collapses re-indented lines into one neutral line by default", () => {
    const out = renderHunk(hunk, { color: false, showWhitespace: false });
    expect(out).toEqual(["@@ -1,5 +1,5 @@", " start();", "  ↳ re-indented 2 lines", "-old();", "+try {"]);
  });
  it("uses singular for a single line", () => {
    const one = { ...hunk, lines: hunk.lines.slice(0, 2) };
    expect(renderHunk(one, { color: false, showWhitespace: false })).toContain("  ↳ re-indented 1 line");
  });
  it("prints -/+ pairs with --show-whitespace", () => {
    const out = renderHunk(hunk, { color: false, showWhitespace: true });
    expect(out).toContain("-  a();");
    expect(out).toContain("+    a();");
    expect(out.join("\n")).not.toContain("↳");
  });
  it("colors added green, removed red, context dim", () => {
    const out = renderHunk(hunk, { color: true, showWhitespace: false });
    expect(out).toContain("\u001b[32m+try {\u001b[0m");
    expect(out).toContain("\u001b[31m-old();\u001b[0m");
    expect(out).toContain("\u001b[2m start();\u001b[0m");
  });
});

describe("renderDryRun with the real engine", () => {
  it("summarizes re-indentation from the core's mutation diff", () => {
    const engine = createEngine();
    const source = "function f() {\n  a();\n  b();\n}\n";
    const fix: FileFix = {
      filePath: "f.ts",
      findingIds: [],
      plan: { splices: [{ startIndex: 15, endIndex: 31, replacement: "try {\n      a();\n      b();\n    } catch (e) {}\n" }] },
    } as unknown as FileFix;
    const sources = new Map([["f.ts", source]]);
    const plain = renderDryRun([fix], sources, engine).text;
    const full = renderDryRun([fix], sources, engine, { color: false, showWhitespace: true }).text;
    expect(plain).toContain("+try {");
    expect(full).toContain("+try {");
    expect(plain.split("\n").length).toBeLessThanOrEqual(full.split("\n").length);
  });
});
