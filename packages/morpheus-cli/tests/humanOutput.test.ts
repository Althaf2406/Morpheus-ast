import { describe, it, expect } from "vitest";
import type { SecurityScanResult } from "morpheus-ast-core";
import { findingReason } from "../src/scan/findingRows.js";
import { renderHumanReport } from "../src/scan/humanReport.js";
import { formatPercent } from "../src/scan/topSection.js";
import { terminalWidth, truncate } from "../src/style/width.js";
import { makeRun, humanRows, seedArb, toFinding } from "./reportRun.js";
import fc from "fast-check";

const seed = { ...fc.sample(seedArb, 1)[0]!, sev: "HIGH" as const, cat: "UNCAUGHT_EXCEPTION" as never, fix: true };
const described = (description: string): SecurityScanResult => ({
  ...toFinding(seed, 0, "fn"),
  title: "Uncaught exception path in: fn",
  description,
});
const run = (description: string, fn = described(description)) => ({
  ...makeRun([seed], [], [], new Map([["fn", "doWork"]])),
  findings: [fn],
});
const strip = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, "");

describe("findings table reason", () => {
  it("extracts the specific reason from the description", () => {
    expect(findingReason(described('Function "f" can throw without a surrounding try/catch (throws). Cyclomatic complexity: 2.'))).toBe("throws");
    const multi = 'Function "f" can throw without a surrounding try/catch (awaits without try/catch, calls JSON.parse, calls g which can throw). Cyclomatic complexity: 3.';
    expect(findingReason(described(multi))).toBe("awaits without try/catch, calls JSON.parse, calls g which can throw");
  });
  it("falls back to the title when the description has no reason", () => {
    expect(findingReason(described("d"))).toBe("Uncaught exception path in: fn");
  });
  it("shows reason and category, not the generic title", () => {
    const text = renderHumanReport(run('x (calls JSON.parse). Cyclomatic complexity: 1.'), false);
    const row = humanRows(text)[0] ?? "";
    expect(row).toContain("calls JSON.parse");
    expect(row).toContain("  uncaught  ");
    expect(row).not.toContain("UNCAUGHT_EXCEPTION");
    expect(row).not.toContain("Uncaught exception path in");
  });
  it("truncates long rows to the width with an ellipsis, keeping the fix marker", () => {
    const long = `x (${"calls something which can throw, ".repeat(10)}end). Cyclomatic complexity: 1.`;
    for (const width of [80, 100, 140]) {
      const row = humanRows(renderHumanReport(run(long), false, width))[0] ?? "";
      expect(row.length).toBeLessThanOrEqual(width);
      expect(row).toContain("…");
      expect(row.endsWith("[fix]")).toBe(true);
    }
  });
  it("uses the full fix marker when the row fits and [fix] when it does not", () => {
    const short = "x (throws). Cyclomatic complexity: 1.";
    expect(humanRows(renderHumanReport(run(short), false, 100))[0]).toMatch(/throws \[fix available\]$/);
    const full = humanRows(renderHumanReport(run(short), false, 100))[0] ?? "";
    expect(humanRows(renderHumanReport(run(short), false, full.length - 1))[0]).toMatch(/throws \[fix\]$/);
  });
  it("shows the location as file:line", () => {
    const row = humanRows(renderHumanReport(run("x (throws)."), false))[0] ?? "";
    expect(row).toContain(`${seed.path}:${seed.line}`);
  });
  it("colors the severity label only when color is on", () => {
    const description = "x (throws). Cyclomatic complexity: 1.";
    expect(renderHumanReport(run(description), true)).toContain("\u001b[31mHIGH\u001b[0m");
    expect(renderHumanReport(run(description), false)).not.toContain("\u001b[");
  });
});

describe("width helpers", () => {
  it("defaults to 100 and honors a real column count", () => {
    expect(terminalWidth(undefined)).toBe(100);
    expect(terminalWidth(0)).toBe(100);
    expect(terminalWidth(72)).toBe(72);
  });
  it("truncate never exceeds the width", () => {
    expect(truncate("abcdef", 4)).toBe("abc…");
    expect(truncate("abc", 4)).toBe("abc");
  });
});

describe("top functions section", () => {
  const top = [
    { functionId: "a", name: "short", filePath: "src/a.ts", line: 7, blastRadiusScore: 0.09009009009009009 },
    { functionId: "b", name: "muchLongerName", filePath: "src/deep/b.ts", line: 120, blastRadiusScore: 0.5 },
  ];
  it("formats percentages with one decimal", () => {
    expect(formatPercent(0.09009009009009009)).toBe("9.0%");
    expect(formatPercent(1)).toBe("100.0%");
  });
  it("prints aligned columns with file:line and no raw scores", () => {
    const text = renderHumanReport(makeRun([], [], top), false);
    expect(text).toContain("Top 5 riskiest functions:");
    expect(text).not.toContain("0.0900");
    const rows = text.split("\n").filter((l) => /^ {2}\d\. /.test(l));
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain("src/a.ts:7");
    expect(rows[1]).toContain("src/deep/b.ts:120");
    expect(rows[0]?.endsWith("  9.0%")).toBe(true);
    expect(rows[1]?.endsWith("50.0%")).toBe(true);
    expect(rows[0]?.indexOf("src/a.ts")).toBe(rows[1]?.indexOf("src/deep/b.ts"));
    expect(rows[0]?.length).toBe(rows[1]?.length);
  });
});

describe("summary footer", () => {
  const fixable = (n: number, fixed: number) => {
    const base = makeRun(Array.from({ length: n }, () => seed));
    const ids = base.findings.slice(0, fixed).map((f) => f.findingId);
    return { ...base, fixAvailable: new Set(ids) };
  };
  it("reports totals, severity split, auto-fixable count and next step", () => {
    const text = strip(renderHumanReport(fixable(23, 21), true));
    expect(text.trimEnd().endsWith("23 findings (23 high) · 21 auto-fixable · run `morpheus fix` to preview")).toBe(true);
  });
  it("omits the fix hint when nothing is fixable and colors the parts", () => {
    const text = renderHumanReport(fixable(2, 0), true);
    expect(strip(text)).toContain("2 findings (2 high) · 0 auto-fixable");
    expect(text).not.toContain("morpheus fix");
    expect(text).toContain("\u001b[32m0 auto-fixable");
  });
  it("is absent when there are no findings", () => {
    expect(renderHumanReport(makeRun([]), false)).not.toContain("auto-fixable");
  });
});
