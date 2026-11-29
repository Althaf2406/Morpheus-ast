import { describe, expect, it } from "vitest";
import type { SecurityScanResult } from "morpheus-ast-core";
import { CliUsageError } from "../src/cli/errors.js";
import { selectFinding } from "../src/bugfix/runBugfix.js";
import { toFinding } from "./reportRun.js";

const finding = (id: string): SecurityScanResult => ({
  ...toFinding({ sev: "HIGH", cat: "VULNERABILITY", path: "src/a.ts", line: 1, tag: "t", fix: false }, 0),
  findingId: id,
});

describe("selectFinding with short ids", () => {
  const full = "finding-03b1f7733141c0";
  const other = "finding-0aaaaaaaaaaaaa";
  const findings = [finding(full), finding(other)];
  it("accepts the full id, the 10-char short id and any unique prefix", () => {
    expect(selectFinding(findings, full).findingId).toBe(full);
    expect(selectFinding(findings, "03b1f77331").findingId).toBe(full);
    expect(selectFinding(findings, "finding-03b").findingId).toBe(full);
    expect(selectFinding(findings, "0a").findingId).toBe(other);
  });
  it("rejects an ambiguous prefix, naming the candidates", () => {
    expect(() => selectFinding(findings, "finding-0")).toThrow(/ambiguous.*03b1f7733141c0.*0aaaaaaaaaaaaa/);
    expect(() => selectFinding(findings, "0")).toThrow(CliUsageError);
  });
  it("rejects an empty id and an unknown id", () => {
    expect(() => selectFinding(findings, "")).toThrow(/No finding/);
    expect(() => selectFinding(findings, "zz")).toThrow(/No finding with id "zz"/);
  });
});
