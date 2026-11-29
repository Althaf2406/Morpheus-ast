/**
 * Shared generators and helpers for the loose-equality property tests.
 */
import * as fc from "fast-check";
import { engine } from "./scan-helpers.js";

export type Comparison = { readonly text: string; readonly counted: boolean };

export const operand = fc.constantFrom("a", "b", "0", "1", "'s'", "'null'", "undefined", "obj.k", "g()");
export const looseOp = fc.constantFrom("==", "!=");
export const nullForm = fc.constantFrom("null", "(null)", "((null))");

export const countedComparison: fc.Arbitrary<Comparison> = fc
  .tuple(operand, looseOp, operand)
  .map(([l, op, r]) => ({ text: `${l} ${op} ${r}`, counted: true }));

export const nullComparison: fc.Arbitrary<Comparison> = fc
  .tuple(operand, looseOp, nullForm, fc.boolean())
  .map(([o, op, n, nullOnLeft]) => ({ text: nullOnLeft ? `${n} ${op} ${o}` : `${o} ${op} ${n}`, counted: false }));

/** Strict comparisons must never be counted either. */
export const strictComparison: fc.Arbitrary<Comparison> = fc
  .tuple(operand, fc.constantFrom("===", "!=="), operand)
  .map(([l, op, r]) => ({ text: `${l} ${op} ${r}`, counted: false }));

export const comparisons = fc.array(fc.oneof(countedComparison, nullComparison, strictComparison), { maxLength: 8 });

/** Loose comparisons inside a nested function belong to that function, not to `f`. */
export const nestedLoose = fc.boolean();

export function buildSource(items: readonly Comparison[], withNested: boolean): string {
  const body = items.map((c, i) => `  if (${c.text}) { sink(${i}); }`).join("\n");
  const nested = withNested ? "  const inner = (p: unknown) => p == 1 || p != 2;\n  inner(0);\n" : "";
  return [
    "declare const obj: { k: unknown };",
    "declare function g(): unknown;",
    "declare function sink(n: number): void;",
    "function f(a: unknown, b: unknown) {",
    body,
    nested + "}",
    "",
  ].join("\n");
}

export function strictify(c: Comparison): Comparison {
  if (!c.counted) return c;
  return { ...c, text: c.text.replace(/ (==|!=) /, (_m, op: string) => ` ${op}= `) };
}

export async function planFor(source: string) {
  const parsed = await engine.parseSourceFiles({
    filePaths: [],
    virtualFiles: [{ filePath: "a.ts", sourceText: source }],
    includeSourceText: true,
  });
  const graph = await engine.buildTopologyGraph(parsed.files);
  const fn = graph.functions.find((candidate) => candidate.name === "f");
  if (fn === undefined) throw new Error("function f not found");
  const finding = (await engine.runSecurityScan(parsed.files)).find(
    (candidate) => candidate.category === "LOOSE_EQUALITY" && candidate.range.startIndex === fn.range.startIndex
  );
  return finding === undefined ? null : engine.planRemediation(finding, source);
}

