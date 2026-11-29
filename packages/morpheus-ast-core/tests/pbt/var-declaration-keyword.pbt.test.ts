/**
 * tests/pbt/var-declaration-keyword.pbt.test.ts
 *
 * Feature: new-remediation-rules, Properties 7 and 9: Var-declaration remediation keyword and splice range
 *
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.7**
 */
import * as fc from "fast-check";
import { RUNS } from "./helpers/new-rules-gen.js";
import { engine } from "./helpers/scan-helpers.js";
import { buildKeywordSource, keywordScenario } from "./helpers/var-keyword-gen.js";

describe("Feature: new-remediation-rules, Property 7: Var-declaration keyword choice matches reassignment", () => {
  it("replaces var with const iff no declared name is reassigned, otherwise with let", async () => {
    await fc.assert(
      fc.asyncProperty(keywordScenario, async (s) => {
        const source = buildKeywordSource(s);
        const parsed = await engine.parseSourceFiles({
          filePaths: [],
          virtualFiles: [{ filePath: "a.ts", sourceText: source }],
          includeSourceText: true,
        });
        const findings = (await engine.runSecurityScan(parsed.files)).filter(
          (finding) => finding.category === "VAR_DECLARATION"
        );
        expect(findings).toHaveLength(s.statements.length);

        for (const st of s.statements) {
          const declText = `  var ${st.names.map((n, i) => `${n} = ${i + 1}`).join(", ")};`;
          const statementStart = source.indexOf(declText) + 2;
          const finding = findings.find((f) => f.range.startIndex === statementStart);
          if (finding === undefined) throw new Error(`no finding for ${declText}`);

          const plan = engine.planRemediation(finding, source);
          if (plan === null) throw new Error(`no plan for ${declText}`);
          expect(plan.splices).toHaveLength(1);
          const splice = plan.splices[0];
          if (splice === undefined) throw new Error("missing splice");

          const anyReassigned = st.kinds.some((k) => k !== "none");
          expect(source.slice(splice.startIndex, splice.endIndex)).toBe("var");
          expect(splice.replacement).toBe(anyReassigned ? "let" : "const");
        }
      }),
      { numRuns: RUNS }
    );
  });
});

describe("Feature: new-remediation-rules, Property 9: Var-declaration remediation touches only the var keyword", () => {
  it("plans one splice covering exactly the var token and leaves every other character unchanged", async () => {
    await fc.assert(
      fc.asyncProperty(keywordScenario, async (s) => {
        const source = buildKeywordSource(s);
        const parsed = await engine.parseSourceFiles({
          filePaths: [],
          virtualFiles: [{ filePath: "a.ts", sourceText: source }],
          includeSourceText: true,
        });
        const findings = (await engine.runSecurityScan(parsed.files)).filter(
          (finding) => finding.category === "VAR_DECLARATION"
        );
        expect(findings).toHaveLength(s.statements.length);
        for (const finding of findings) {
          const plan = engine.planRemediation(finding, source);
          if (plan === null) throw new Error("no plan for VAR_DECLARATION finding");
          expect(plan.splices).toHaveLength(1);
          const splice = plan.splices[0];
          if (splice === undefined) throw new Error("missing splice");
          // Range is exactly the `var` keyword token at the start of the statement.
          expect(splice.startIndex).toBe(finding.range.startIndex);
          expect(splice.endIndex - splice.startIndex).toBe(3);
          expect(source.slice(splice.startIndex, splice.endIndex)).toBe("var");
          expect(["const", "let"]).toContain(splice.replacement);
          // Applying the splice changes nothing outside the keyword token.
          const result = source.slice(0, splice.startIndex) + splice.replacement + source.slice(splice.endIndex);
          expect(result.slice(0, splice.startIndex)).toBe(source.slice(0, splice.startIndex));
          expect(result.slice(splice.startIndex + splice.replacement.length)).toBe(source.slice(splice.endIndex));
        }
      }),
      { numRuns: RUNS }
    );
  });
});
