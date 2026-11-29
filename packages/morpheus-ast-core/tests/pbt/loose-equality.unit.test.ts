/**
 * tests/pbt/loose-equality.unit.test.ts
 *
 * Concrete-example tests for the loose-equality detector and its remediation (new-remediation-rules, task 3.15).
 *
 * **Validates: Requirements 1.3, 1.4, 1.7**
 */
import { createEngine } from "../../src/index.js";
import { planRemediation } from "../../src/remediation/index.js";
import { SurgicalMutator } from "../../src/mutator/index.js";
import type { FunctionNode, SecurityScanResult } from "../../src/contracts.js";

const engine = createEngine();

async function analyse(
  source: string,
  name: string
): Promise<{ fn: FunctionNode; findings: SecurityScanResult[] }> {
  const parsed = await engine.parseSourceFiles({
    filePaths: [],
    virtualFiles: [{ filePath: "a.ts", sourceText: source }],
    includeSourceText: true,
  });
  const graph = await engine.buildTopologyGraph(parsed.files);
  const fn = graph.functions.find((candidate) => candidate.name === name);
  if (fn === undefined) throw new Error(`function ${name} not found`);
  const findings = (await engine.runSecurityScan(parsed.files)).filter(
    (finding) => finding.category === "LOOSE_EQUALITY" && finding.range.startIndex === fn.range.startIndex
  );
  return { fn, findings };
}

describe("loose equality: mixed null and non-null comparisons", () => {
  const source = [
    "function mixed(a: unknown, b: unknown) {",
    "  if (a == null) return 0;",
    "  if (null != b) return 1;",
    "  if (a == b) return 2;",
    "  if (a != 3) return 3;",
    "  return 4;",
    "}",
    "",
  ].join("\n");

  it("counts only the non-null comparisons and yields one LOW finding", async () => {
    const { fn, findings } = await analyse(source, "mixed");
    expect(fn.looseEqualityCount).toBe(2);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.severity).toBe("LOW");
  });

  it("rewrites only the counted operators and leaves null comparisons untouched", async () => {
    const { findings } = await analyse(source, "mixed");
    const finding = findings[0];
    if (finding === undefined) throw new Error("expected a finding");

    const plan = planRemediation(finding, source);
    if (plan === null) throw new Error("expected a plan");
    expect(plan.splices).toHaveLength(2);

    const mutator = new SurgicalMutator();
    const { mutated, rollbackRecord } = mutator.applyToString(source, plan.splices);
    expect(mutated).toContain("if (a == null) return 0;");
    expect(mutated).toContain("if (null != b) return 1;");
    expect(mutated).toContain("if (a === b) return 2;");
    expect(mutated).toContain("if (a !== 3) return 3;");
    expect(mutator.rollbackString(mutated, rollbackRecord)).toBe(source);

    const after = await analyse(mutated, "mixed");
    expect(after.findings).toEqual([]);
  });
});

describe("loose equality: only null comparisons", () => {
  const source = [
    "function onlyNull(a: unknown, b: unknown, c: unknown) {",
    "  if (a == null) return 0;",
    "  if (b != null) return 1;",
    "  if (null == c) return 2;",
    "  if ((null) != a) return 3;",
    "  return 4;",
    "}",
    "",
  ].join("\n");

  it("has a zero count and no finding", async () => {
    const { fn, findings } = await analyse(source, "onlyNull");
    expect(fn.looseEqualityCount).toBe(0);
    expect(findings).toEqual([]);
  });
});
