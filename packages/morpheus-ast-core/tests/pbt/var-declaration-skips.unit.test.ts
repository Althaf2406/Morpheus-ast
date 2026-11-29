/**
 * tests/pbt/var-declaration-skips.unit.test.ts
 *
 * Feature: new-remediation-rules, example tests for VAR_DECLARATION skip cases.
 *
 * **Validates: Requirements 3.8, 3.10, 5.8**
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

describe("VAR_DECLARATION skip example tests", () => {
  it("yields no finding and does not throw for a var referenced outside its declaring block (Req 3.8, 3.10, 5.8)", async () => {
    const source = "function f(a) { if (a) { var x = 1 } return x; }";
    await expect(varFindings(source)).resolves.toHaveLength(0);
  });
});

/** Req 3.9, 3.10, 5.9: a name declared with var twice is skipped; independent names still yield a Finding. */
describe("VAR_DECLARATION duplicate-declaration example tests", () => {
  it("yields no finding and does not throw for a name declared with var twice (Req 3.9, 3.10, 5.9)", async () => {
    const source = "function f() { var x = 1; var x = 2; return x; }";
    await expect(varFindings(source)).resolves.toHaveLength(0);
  });

  it("skips x but still reports independent y when the second declaration is in an inner block (Req 3.9, 3.10, 5.9)", async () => {
    const source = "function f(a) { var x = 1; if (a) { var x = 2; } var y = 3; return x + y; }";
    const findings = await varFindings(source);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.title).toContain("(y)");
  });

  it("skips x but still reports independent y when the second declaration is in a for-of head (Req 3.9, 3.10, 5.9)", async () => {
    const source = "function f(xs) { var x = 1; for (var x of xs) { } var y = 3; return x + y; }";
    const findings = await varFindings(source);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.title).toContain("(y)");
  });
});
