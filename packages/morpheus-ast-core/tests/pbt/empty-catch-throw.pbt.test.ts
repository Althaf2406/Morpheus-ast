/**
 * tests/pbt/empty-catch-throw.pbt.test.ts
 *
 * Feature: new-remediation-rules, Property 5: Empty-catch remediation inserts a correctly-formed throw
 *
 * **Validates: Requirements 2.5, 2.6, 2.7**
 */
import * as fc from "fast-check";
import * as ts from "typescript";
import { RUNS } from "./helpers/new-rules-gen.js";
import { content, engine, scanCategory } from "./helpers/scan-helpers.js";
import type { Content } from "./helpers/scan-helpers.js";

const throwFnName = fc.constantFrom("handleLogin", "loadData", "syncState", "run_task", "$flush");
const throwBindingName = fc.constantFrom("e", "err", "caught", "ex");

function throwSource(fnName: string, binding: string | null, kind: Content): string {
  const clause = binding === null ? "catch" : `catch (${binding})`;
  const block = kind === "comment" ? "{ /* ignored */ }" : "{}";
  return [
    "declare function risky(): void;",
    `function ${fnName}() {`,
    "  try {",
    "    risky();",
    `  } ${clause} ${block}`,
    "}",
    "",
  ].join("\n");
}

describe("Feature: new-remediation-rules, Property 5: Empty-catch remediation inserts a correctly-formed throw with the chosen cause form", () => {
  it("inserts throw new Error(...) in the Cause_Form or Plain_Form, referencing the (added) binding and the function name", async () => {
    await fc.assert(
      fc.asyncProperty(
        throwFnName,
        fc.option(throwBindingName, { nil: null }),
        content,
        fc.boolean(),
        async (fnName, binding, kind, errorCause) => {
          const source = throwSource(fnName, binding, kind);
          const findings = await scanCategory(source, "EMPTY_CATCH");
          expect(findings).toHaveLength(1);

          const request = engine.planRemediation(findings[0]!, source, { errorCause });
          expect(request).not.toBeNull();
          const { mutatedSource: mutated, rollbackRecord } = engine.applyMutationToText(source, request!.splices);
          expect(engine.rollbackMutationText(mutated, rollbackRecord)).toBe(source);

          const sf = ts.createSourceFile("a.ts", mutated, ts.ScriptTarget.Latest, true);
          let clause: ts.CatchClause | undefined;
          const visit = (node: ts.Node): void => {
            if (ts.isCatchClause(node)) clause = node;
            ts.forEachChild(node, visit);
          };
          visit(sf);
          expect(clause).toBeDefined();

          // A binding exists; the original one is kept when present.
          const decl = clause!.variableDeclaration;
          expect(decl).toBeDefined();
          expect(ts.isIdentifier(decl!.name)).toBe(true);
          const id = (decl!.name as ts.Identifier).text;
          if (binding !== null) expect(id).toBe(binding);

          // The block holds exactly one throw new Error(...).
          const statements = clause!.block.statements;
          expect(statements).toHaveLength(1);
          const stmt = statements[0]!;
          expect(ts.isThrowStatement(stmt)).toBe(true);
          const expr = (stmt as ts.ThrowStatement).expression;
          expect(ts.isNewExpression(expr)).toBe(true);
          const created = expr as ts.NewExpression;
          expect(created.expression.getText(sf)).toBe("Error");
          const args = created.arguments ?? [];

          if (errorCause) {
            // Cause_Form: new Error("<fn> failed", { cause: <binding> })
            expect(args).toHaveLength(2);
            expect(ts.isStringLiteral(args[0]!)).toBe(true);
            expect((args[0] as ts.StringLiteral).text).toContain(fnName);
            expect(ts.isObjectLiteralExpression(args[1]!)).toBe(true);
            const props = (args[1] as ts.ObjectLiteralExpression).properties;
            expect(props).toHaveLength(1);
            const prop = props[0]! as ts.PropertyAssignment;
            expect(prop.name.getText(sf)).toBe("cause");
            expect(prop.initializer.getText(sf)).toBe(id);
          } else {
            // Plain_Form: new Error(`<fn> failed: ${String(<binding>)}`)
            expect(args).toHaveLength(1);
            const arg = args[0]!;
            expect(ts.isTemplateExpression(arg)).toBe(true);
            const tpl = arg as ts.TemplateExpression;
            expect(tpl.head.text).toContain(fnName);
            expect(tpl.templateSpans).toHaveLength(1);
            expect(tpl.templateSpans[0]!.expression.getText(sf)).toBe(`String(${id})`);
          }
        }
      ),
      { numRuns: RUNS }
    );
  });
});

