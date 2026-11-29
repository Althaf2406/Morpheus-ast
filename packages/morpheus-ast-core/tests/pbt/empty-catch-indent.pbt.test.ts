/**
 * tests/pbt/empty-catch-indent.pbt.test.ts
 *
 * Feature: new-remediation-rules, Property 6: Empty-catch remediation indentation matches the surrounding code
 *
 * **Validates: Requirements 2.8**
 */
import * as fc from "fast-check";
import { RUNS } from "./helpers/new-rules-gen.js";
import { engine, scanCategory } from "./helpers/scan-helpers.js";


const indentUnit = fc.constantFrom("  ", "    ", "\t");
const nestingDepth = fc.integer({ min: 0, max: 3 });
const blockShape = fc.constantFrom<"inline" | "multiline">("inline", "multiline");

/** Builds a file indented consistently with `unit`; the try/catch sits `depth` blocks deep inside `target`. */
function indentedSource(unit: string, depth: number, shape: "inline" | "multiline", binding: boolean): string {
  const lines: string[] = ["declare function risky(): void;", "declare const c: boolean;", "function target() {"];
  for (let level = 0; level < depth; level++) lines.push(`${unit.repeat(level + 1)}if (c) {`);
  const base = unit.repeat(depth + 1);
  const clause = binding ? "catch (e)" : "catch";
  lines.push(`${base}try {`, `${base}${unit}risky();`);
  if (shape === "inline") {
    lines.push(`${base}} ${clause} {}`);
  } else {
    lines.push(`${base}} ${clause} {`, `${base}}`);
  }
  for (let level = depth - 1; level >= 0; level--) lines.push(`${unit.repeat(level + 1)}}`);
  lines.push("}", "");
  return lines.join("\n");
}

describe("Feature: new-remediation-rules, Property 6: Empty-catch remediation indentation matches the surrounding code", () => {
  it("indents the inserted throw one indentation unit deeper than the catch clause, using the source's own unit", async () => {
    await fc.assert(
      fc.asyncProperty(
        indentUnit,
        nestingDepth,
        blockShape,
        fc.boolean(),
        fc.boolean(),
        async (unit, depth, shape, binding, errorCause) => {
          const source = indentedSource(unit, depth, shape, binding);
          const findings = await scanCategory(source, "EMPTY_CATCH");
          expect(findings).toHaveLength(1);

          const request = engine.planRemediation(findings[0]!, source, { errorCause });
          expect(request).not.toBeNull();
          const { mutatedSource: mutated } = engine.applyMutationToText(source, request!.splices);

          const outLines = mutated.split("\n");
          const throwLines = outLines.filter((line) => line.trimStart().startsWith("throw "));
          expect(throwLines).toHaveLength(1);
          const throwLine = throwLines[0]!;
          const throwIndent = throwLine.slice(0, throwLine.length - throwLine.trimStart().length);

          const clauseLine = outLines.find((line) => line.trimStart().startsWith("} catch"));
          expect(clauseLine).toBeDefined();
          const clauseIndent = clauseLine!.slice(0, clauseLine!.length - clauseLine!.trimStart().length);

          const expected = unit.repeat(depth + 2);
          expect(clauseIndent).toBe(unit.repeat(depth + 1));
          expect(throwIndent).toBe(`${clauseIndent}${unit}`);
          expect(throwIndent).toBe(expected);
        }
      ),
      { numRuns: RUNS }
    );
  });
});
