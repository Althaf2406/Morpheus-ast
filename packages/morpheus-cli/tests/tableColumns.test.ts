import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { categoryLabel, shortId } from "../src/scan/labels.js";
import { renderHumanReport } from "../src/scan/humanReport.js";
import { humanRows, makeRun, seedArb, toFinding } from "./reportRun.js";

const seed = { ...fc.sample(seedArb, 1)[0]!, sev: "HIGH" as const, cat: "UNCAUGHT_EXCEPTION" as never, fix: true };
const described = (description: string) => ({ ...toFinding(seed, 0, "fn"), description });

describe("table columns", () => {
  const withName = (name: string, description = "x (calls something which can throw, awaits without try/catch).") => ({
    ...makeRun([seed], [], [], new Map([["fn", name]])),
    findings: [described(description)],
  });
  const cells = (row: string) => row.split(/ {2,}/);
  it("puts the function name right after the severity", () => {
    const [id, sev, name, category, where] = cells(humanRows(renderHumanReport(withName("doWork"), false))[0] ?? "");
    expect(id).toBe(shortId(`F0-${seed.tag}`));
    expect([sev, name, category]).toEqual(["HIGH", "doWork", "uncaught"]);
    expect(where).toBe(`${seed.path}:${seed.line}`);
  });
  it("shortens ids to 10 characters after the finding- prefix", () => {
    expect(shortId("finding-03b1f7733141c0")).toBe("03b1f77331");
    expect(shortId("F0-ab")).toBe("F0-ab");
  });
  it("abbreviates known categories and leaves others alone", () => {
    expect(categoryLabel("UNCAUGHT_EXCEPTION")).toBe("uncaught");
    expect(categoryLabel("UNUSED_VARIABLE")).toBe("unused-var");
    expect(categoryLabel("CODE_SMELL")).toBe("smell");
    expect(categoryLabel("VULNERABILITY")).toBe("vuln");
    expect(categoryLabel("INJECTION")).toBe("INJECTION");
  });
  it("on a narrow terminal truncates name and reason but never file:line", () => {
    const longName = "callback passed to someVeryLongFunctionName";
    for (const width of [70, 80, 90]) {
      const row = humanRows(renderHumanReport(withName(longName), false, width))[0] ?? "";
      expect(row.length).toBeLessThanOrEqual(width);
      expect(row).toContain(`${seed.path}:${seed.line}`);
      expect(row).toContain("…");
      expect(row).toContain("callback p");
    }
  });
  it("shows the whole name and reason when the row fits", () => {
    const row = humanRows(renderHumanReport(withName("doWork", "x (throws)."), false, 120))[0] ?? "";
    expect(row).toContain("  doWork  ");
    expect(row).toContain("throws [fix available]");
    expect(row).not.toContain("…");
  });
});
