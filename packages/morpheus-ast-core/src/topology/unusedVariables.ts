import * as ts from "typescript";
import { isLoopAdjacent } from "./emptyCatch.js";

export function detectUnusedVariables(
  fnNode: ts.Node,
  _sourceFile: ts.SourceFile
): string[] {
  const declared = new Map<string, number>(); // name → declaration count
  const used = new Set<string>();

  const visit = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      const name = node.name.text;
      // The empty-catch finding owns an empty catch clause and its binding.
      const owner = node.parent;
      if (ts.isCatchClause(owner) && owner.block.statements.length === 0 && !isLoopAdjacent(owner)) {
        ts.forEachChild(node, visit);
        return;
      }
      declared.set(name, (declared.get(name) ?? 0) + 1);
    }
    if (ts.isIdentifier(node)) {
      const parent = node.parent;
      // Don't count the declaration itself as a use
      if (!ts.isVariableDeclaration(parent) || parent.name !== node) {
        used.add(node.text);
      }
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(fnNode, visit);

  const unused: string[] = [];
  for (const [name] of declared) {
    if (!used.has(name)) unused.push(name);
  }
  return unused;
}
