/**
 * tests/pbt/catch-clause-ownership.pbt.test.ts
 *
 * Property: for any function, no two findings produce splices that touch the same catch clause.
 * An empty catch clause belongs to the empty-catch finding alone, so the unused-variable finding
 * must not claim its binding.
 */
import * as fc from "fast-check";
import * as ts from "typescript";
import { engine } from "./helpers/scan-helpers.js";

const binding = fc.constantFrom<string | null>("e", "err", "caught", null);
const body = fc.constantFrom("", " /* ignored */ ", " log(e); ", " return 0; ");
const withUnusedVar = fc.boolean();
const inLoop = fc.boolean();

function build(clauses: readonly { b: string | null; body: string }[], unused: boolean, loop: boolean): string {
  const tries = clauses.map(({ b, body: inner }) => {
    const head = b === null ? "catch" : `catch (${b})`;
    return `try { risky(); } ${head} {${inner}}`;
  });
  const wrapped = loop ? tries.map((t) => `for (;;) { ${t} }`) : tries;
  return [
    "declare function risky(): void;",
    "declare function log(x: unknown): void;",
    "function run(raw: string) {",
    ...(unused ? ["  const spare = 1;"] : []),
    ...wrapped.map((t) => `  ${t}`),
    "}",
    "",
  ].join("\n");
}

describe("Property: each catch clause is touched by at most one finding", () => {
  it("never lets two findings splice the same catch clause", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.record({ b: binding, body }), { minLength: 1, maxLength: 3 }),
        withUnusedVar,
        inLoop,
        async (clauses, unused, loop) => {
          const source = build(clauses, unused, loop);
          const parsed = await engine.parseSourceFiles({
            filePaths: [],
            virtualFiles: [{ filePath: "a.ts", sourceText: source }],
            includeSourceText: true,
          });
          const findings = await engine.runSecurityScan(parsed.files);
          const sf = ts.createSourceFile("a.ts", source, ts.ScriptTarget.Latest, true);
          const ranges: { start: number; end: number }[] = [];
          const visit = (n: ts.Node): void => {
            if (ts.isCatchClause(n)) ranges.push({ start: n.getStart(sf), end: n.getEnd() });
            ts.forEachChild(n, visit);
          };
          visit(sf);
          for (const range of ranges) {
            const touching = new Set<string>();
            for (const finding of findings) {
              const plan = engine.planRemediation(finding, source);
              if (plan === null) continue;
              if (plan.splices.some((s) => s.startIndex <= range.end && s.endIndex >= range.start)) {
                touching.add(finding.findingId);
              }
            }
            expect(touching.size).toBeLessThanOrEqual(1);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
