/**
 * topology/naming.ts
 *
 * Deterministic, readable names for function-like nodes. The name depends only on the source
 * text, so it is identical across repeated parses, and after a mutation is rolled back.
 *
 * Order of rules (first match wins):
 *   1. declared name (function declaration, method, class member)
 *   2. variable / const the function is assigned to
 *   3. object property, class property or assignment target (`a.b = () => {}` gives "b")
 *   4. `export default` gives "default export"
 *   5. inline callback: "callback passed to <callee>"
 *   6. other nested function: "callback in <enclosing function name>"
 *   7. fallback: "anonymous (line N)", with N the 1-based start line
 *
 * Synthesized names (rules 4 to 7) that would repeat within one file get " (line N)" appended,
 * and " #k" when the line also repeats, so every name in a file is unique.
 */
import * as ts from "typescript";
import { calleeOfArgument, clean, directName, isImmediatelyInvoked } from "./nameResolution.js";


export type FunctionLike =
  | ts.FunctionDeclaration
  | ts.FunctionExpression
  | ts.ArrowFunction
  | ts.MethodDeclaration;

export function isFunctionLike(node: ts.Node): node is FunctionLike {
  return (
    ts.isFunctionDeclaration(node) ||
    ts.isFunctionExpression(node) ||
    ts.isArrowFunction(node) ||
    ts.isMethodDeclaration(node)
  );
}

/** The name used in function ids before readable names existed. Kept so ids stay unchanged. */
export function legacyFunctionName(node: FunctionLike, sourceFile: ts.SourceFile): string {
  if (ts.isFunctionDeclaration(node) && node.name != null) return node.name.text;
  if (ts.isMethodDeclaration(node) && ts.isIdentifier(node.name)) return node.name.text;
  const parent = node.parent;
  if (parent != null && ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
    return parent.name.text;
  }
  return `<anonymous:${node.getStart(sourceFile)}>`;
}

function lineOf(node: ts.Node, sourceFile: ts.SourceFile): number {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
}

function isSynthesized(name: string): boolean {
  return name.startsWith("callback ") || name.startsWith("anonymous (");
}

/** Name before uniqueness is enforced. */
function baseName(node: FunctionLike, sourceFile: ts.SourceFile): string {
  const direct = directName(node);
  if (direct !== null) {
    const cleaned = clean(direct);
    if (cleaned !== "") return cleaned;
  }
  if (!isImmediatelyInvoked(node)) {
    const callee = calleeOfArgument(node);
    if (callee !== null) {
      const cleaned = clean(callee);
      if (cleaned !== "") return `callback passed to ${cleaned}`;
    }
    for (let up: ts.Node | undefined = node.parent; up != null; up = up.parent) {
      if (isFunctionLike(up)) {
        const enclosing = baseName(up, sourceFile);
        if (!isSynthesized(enclosing)) return `callback in ${enclosing}`;
      }
    }
  }
  return `anonymous (line ${lineOf(node, sourceFile)})`;
}

/**
 * Names for every function-like node of a file. Real declared names are never changed (calls
 * are resolved through them). Synthesized names are made unique within the file.
 */
export function computeFunctionNames(sourceFile: ts.SourceFile): Map<ts.Node, string> {
  const nodes: FunctionLike[] = [];
  const visit = (node: ts.Node): void => {
    if (isFunctionLike(node)) nodes.push(node);
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);

  const bases = nodes.map((node) => baseName(node, sourceFile));
  const synthesizedCount = new Map<string, number>();
  nodes.forEach((node, i) => {
    const base = bases[i] ?? "";
    if (directName(node) === null || base === "default export") {
      synthesizedCount.set(base, (synthesizedCount.get(base) ?? 0) + 1);
    }
  });

  const result = new Map<ts.Node, string>();
  const used = new Set<string>();
  nodes.forEach((node, i) => {
    const base = bases[i] ?? "";
    const synthesized = directName(node) === null || base === "default export";
    let name = base;
    if (synthesized && !base.startsWith("anonymous (") && (synthesizedCount.get(base) ?? 0) > 1) {
      name = `${base} (line ${lineOf(node, sourceFile)})`;
    }
    if (synthesized && used.has(name)) {
      let k = 2;
      while (used.has(`${name} #${k}`)) k++;
      name = `${name} #${k}`;
    }
    used.add(name);
    result.set(node, name);
  });
  return result;
}
