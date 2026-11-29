/**
 * Empty catch-clause fact collector.
 *
 * Reports catch clauses whose block holds no statements (a comment-only block
 * has no statements in the AST, so it counts as empty). A clause is excluded
 * when the nearest enclosing loop or function boundary is a loop.
 */
import * as ts from "typescript";
import type { SourceRange } from "../contracts.js";
import { isFunctionLike } from "./naming.js";

function isFunctionBoundary(node: ts.Node): boolean {
  return isFunctionLike(node) || ts.isConstructorDeclaration(node) || ts.isAccessor(node);
}

function isLoop(node: ts.Node): boolean {
  return (
    ts.isForStatement(node) ||
    ts.isForInStatement(node) ||
    ts.isForOfStatement(node) ||
    ts.isWhileStatement(node) ||
    ts.isDoStatement(node)
  );
}

/** True when the nearest loop-or-function ancestor of `clause` is a loop. */
export function isLoopAdjacent(clause: ts.Node): boolean {
  for (let up: ts.Node | undefined = clause.parent; up != null; up = up.parent) {
    if (isLoop(up)) return true;
    if (isFunctionBoundary(up)) return false;
  }
  return false;
}

function toRange(node: ts.Node, sourceFile: ts.SourceFile): SourceRange {
  const start = node.getStart(sourceFile);
  const end = node.getEnd();
  const s = sourceFile.getLineAndCharacterOfPosition(start);
  const e = sourceFile.getLineAndCharacterOfPosition(end);
  return {
    filePath: sourceFile.fileName,
    startLine: s.line + 1,
    startColumn: s.character,
    endLine: e.line + 1,
    endColumn: e.character,
    startIndex: start,
    endIndex: end,
  };
}

/** Empty (or comment-only) catch clauses in a function, excluding loop-adjacent ones. */
export function collectEmptyCatchFacts(
  fnNode: ts.Node,
  sourceFile: ts.SourceFile
): SourceRange[] {
  const found: SourceRange[] = [];
  const visit = (node: ts.Node): void => {
    if (node !== fnNode && isFunctionBoundary(node)) return;
    if (
      ts.isCatchClause(node) &&
      node.block.statements.length === 0 &&
      !isLoopAdjacent(node)
    ) {
      found.push(toRange(node, sourceFile));
    }
    ts.forEachChild(node, visit);
  };
  visit(fnNode);
  return found;
}
