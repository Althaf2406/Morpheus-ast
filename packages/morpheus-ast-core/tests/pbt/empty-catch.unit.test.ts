/**
 * tests/pbt/empty-catch.unit.test.ts
 *
 * Feature: new-remediation-rules, example tests for EMPTY_CATCH.
 *
 * **Validates: Requirements 2.2, 2.3, 2.4, 2.7, 2.9, 5.5**
 */
import { createEngine } from "../../src/index.js";
import type { SecurityScanResult } from "../../src/contracts.js";

const engine = createEngine();

async function emptyCatchFindings(source: string): Promise<SecurityScanResult[]> {
  const parsed = await engine.parseSourceFiles({
    filePaths: [],
    virtualFiles: [{ filePath: "a.ts", sourceText: source }],
    includeSourceText: true,
  });
  return (await engine.runSecurityScan(parsed.files)).filter((f) => f.category === "EMPTY_CATCH");
}

describe("EMPTY_CATCH example tests", () => {
  it("treats a comment-only catch block as empty (Req 2.2, 5.5)", async () => {
    const source = "function f() {\n  try { g(); } catch (e) {\n    // ignored\n  }\n}\n";
    const findings = await emptyCatchFindings(source);
    expect(findings).toHaveLength(1);
    expect(findings[0]!.severity).toBe("MEDIUM");
  });

  it("produces no finding for a catch directly inside a loop body (Req 2.3, 2.9)", async () => {
    const source =
      "function f(xs: number[]) {\n  for (const x of xs) {\n    try { g(x); } catch (e) {}\n  }\n}\n";
    expect(await emptyCatchFindings(source)).toHaveLength(0);
  });

  it("still reports a catch inside a nested function within a loop (Req 2.4, 5.5)", async () => {
    const source =
      "function f(xs: number[]) {\n  for (const x of xs) {\n    const h = () => {\n      try { g(x); } catch (e) {}\n    };\n    h();\n  }\n}\n";
    expect(await emptyCatchFindings(source)).toHaveLength(1);
  });

  it("adds an `error` binding when the catch clause has none (Req 2.7, 5.5)", async () => {
    const source = "function f() {\n  try { g(); } catch {\n  }\n}\n";
    const findings = await emptyCatchFindings(source);
    expect(findings).toHaveLength(1);

    const request = engine.planRemediation(findings[0]!, source);
    expect(request).not.toBeNull();
    const applied = engine.applyMutationToText(source, request!.splices);
    expect(applied.mutatedSource).toMatch(/catch\s*\(error\)/);
    expect(applied.mutatedSource).toMatch(/throw new Error\([`"]f failed.*error/);
    expect(engine.rollbackMutationText(applied.mutatedSource, applied.rollbackRecord)).toBe(source);
    expect(await emptyCatchFindings(applied.mutatedSource)).toHaveLength(0);
  });
});
