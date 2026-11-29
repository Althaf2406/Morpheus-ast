/**
 * tests/pbt/var-declaration.unit.test.ts
 *
 * Feature: new-remediation-rules, example tests for VAR_DECLARATION.
 *
 * **Validates: Requirements 3.4, 3.5, 3.6, 5.5**
 */
import { createEngine } from "../../src/index.js";
import type { SecurityScanResult } from "../../src/contracts.js";

const engine = createEngine();

async function varFindings(source: string): Promise<SecurityScanResult[]> {
  const parsed = await engine.parseSourceFiles({
    filePaths: [],
    virtualFiles: [{ filePath: "a.ts", sourceText: source }],
    includeSourceText: true,
  });
  return (await engine.runSecurityScan(parsed.files)).filter((f) => f.category === "VAR_DECLARATION");
}

function remediate(finding: SecurityScanResult, source: string): string {
  const request = engine.planRemediation(finding, source);
  expect(request).not.toBeNull();
  return engine.applyMutationToText(source, request!.splices).mutatedSource;
}

describe("VAR_DECLARATION example tests", () => {
  it("uses const for a never-reassigned var and let after destructuring reassignment (Req 3.4, 5.5)", async () => {
    const source = "function f() {\n  var a = 1;\n  var b = 2;\n  [a] = [3];\n  return a + b;\n}\n";
    const findings = await varFindings(source);
    expect(findings).toHaveLength(2);
    const forA = findings.find((x) => x.description.includes("declares a with var"))!;
    const forB = findings.find((x) => x.description.includes("declares b with var"))!;
    expect(forA.severity).toBe("LOW");
    expect(remediate(forA, source)).toContain("let a = 1;");
    expect(remediate(forB, source)).toContain("const b = 2;");
  });

  it("uses let when an object destructuring assignment targets the name (Req 3.4)", async () => {
    const source = "function f(o: { p: number }) {\n  var a = 1;\n  ({ p: a } = o);\n  return a;\n}\n";
    const findings = await varFindings(source);
    expect(findings).toHaveLength(1);
    expect(remediate(findings[0]!, source)).toContain("let a = 1;");
  });

  it("uses let when a for-of head reassigns the name (Req 3.4, 5.5)", async () => {
    const source = "function f(xs: number[]) {\n  var x = 0;\n  for (x of xs) {\n    g(x);\n  }\n  return x;\n}\n";
    const findings = await varFindings(source);
    expect(findings).toHaveLength(1);
    expect(remediate(findings[0]!, source)).toContain("let x = 0;");
  });

  it("skips a use-before-declaration var and still reports another safe one (Req 3.5, 3.6, 5.5)", async () => {
    const source = "function f() {\n  g(x);\n  var x = 1;\n  var y = 2;\n  return y;\n}\n";
    const findings = await varFindings(source);
    expect(findings).toHaveLength(1);
    expect(findings[0]!.description).toContain("declares y with var");
    expect(findings[0]!.description).not.toContain("declares x");
    expect(remediate(findings[0]!, source)).toContain("const y = 2;");
  });
});
