/**
 * topology/varScope.ts
 *
 * Scope-scanning helpers for the `var` declaration collector. All scans cover the function
 * scope only: nested function-like nodes are analysed on their own and are never entered.
 */
import * as ts from "typescript";
import type { SourceRange } from "../contracts.js";
import { isFunctionLike } from "./naming.js";

/** True for nodes that open their own function scope. */
export function isScopeBoundary(node: ts.Node): boolean {
  return isFunctionLike(node) || ts.isConstructorDeclaration(node) || ts.isAccessor(node);
}

/** Visits every node inside `fnNode` (not `fnNode` itself), without entering nested functions. */
export function walkScope(fnNode: ts.Node, onNode: (node: ts.Node) => void): void {
  const visit = (node: ts.Node): void => {
    if (isScopeBoundary(node)) return;
    onNode(node);
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(fnNode, visit);
}

/** Every name bound by a declaration name, including names inside destructuring patterns. */
export function collectBindingNames(name: ts.BindingName): string[] {
  if (ts.isIdentifier(name)) return [name.text];
  const names: string[] = [];
  for (const element of name.elements) {
    if (ts.isBindingElement(element)) names.push(...collectBindingNames(element.name));
  }
  return names;
}

/** False for identifiers that only name a property, key, or label rather than a variable. */
export function isReferenceIdentifier(id: ts.Identifier): boolean {
  const parent = id.parent;
  if (parent === undefined) return true;
  if (ts.isPropertyAccessExpression(parent) && parent.name === id) return false;
  if (ts.isQualifiedName(parent) && parent.right === id) return false;
  if (ts.isPropertyAssignment(parent) && parent.name === id) return false;
  if (ts.isBindingElement(parent) && parent.propertyName === id) return false;
  if (ts.isLabeledStatement(parent) && parent.label === id) return false;
  if ((ts.isBreakOrContinueStatement(parent)) && parent.label === id) return false;
  if (
    (ts.isPropertyDeclaration(parent) ||
      ts.isPropertySignature(parent) ||
      ts.isMethodSignature(parent) ||
      ts.isEnumMember(parent)) &&
    parent.name === id
  ) {
    return false;
  }
  return true;
}

/**
 * Counts `var` bindings per name across the function scope. Statements, `for` / `for-in` /
 * `for-of` heads and declarations in inner blocks all count; nested functions are not entered.
 */
export function countVarBindings(fnNode: ts.Node): Map<string, number> {
  const counts = new Map<string, number>();
  walkScope(fnNode, (node) => {
    if (!ts.isVariableDeclarationList(node)) return;
    if ((node.flags & ts.NodeFlags.BlockScoped) !== 0) return;
    for (const declaration of node.declarations) {
      for (const name of collectBindingNames(declaration.name)) {
        counts.set(name, (counts.get(name) ?? 0) + 1);
      }
    }
  });
  return counts;
}

/** Every variable-reference identifier in the function scope, in source order. */
export function collectScopeIdentifiers(fnNode: ts.Node): ts.Identifier[] {
  const found: ts.Identifier[] = [];
  walkScope(fnNode, (node) => {
    if (ts.isIdentifier(node) && isReferenceIdentifier(node)) found.push(node);
  });
  return found;
}

function isPlainAssignment(node: ts.Node): node is ts.BinaryExpression {
  return (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
    node.operatorToken.kind <= ts.SyntaxKind.LastAssignment
  );
}

/**
 * True when the identifier is written to: `=`, compound assignment, `++`/`--`, a destructuring
 * assignment target, or the head of a `for-in` / `for-of` loop.
 */
export function isWriteTarget(id: ts.Identifier): boolean {
  let current: ts.Node = id;
  for (;;) {
    const parent: ts.Node | undefined = current.parent;
    if (parent === undefined) return false;
    if (isPlainAssignment(parent)) return parent.left === current;
    if (ts.isPrefixUnaryExpression(parent) || ts.isPostfixUnaryExpression(parent)) {
      return parent.operator === ts.SyntaxKind.PlusPlusToken || parent.operator === ts.SyntaxKind.MinusMinusToken;
    }
    if (ts.isForInStatement(parent) || ts.isForOfStatement(parent)) return parent.initializer === current;
    const transparent =
      ts.isParenthesizedExpression(parent) ||
      ts.isArrayLiteralExpression(parent) ||
      ts.isObjectLiteralExpression(parent) ||
      ts.isSpreadElement(parent) ||
      ts.isSpreadAssignment(parent) ||
      ts.isShorthandPropertyAssignment(parent) ||
      (ts.isPropertyAssignment(parent) && parent.initializer === current);
    if (!transparent) return false;
    current = parent;
  }
}

/** Builds a SourceRange for a node. */
export function toSourceRange(node: ts.Node, sourceFile: ts.SourceFile): SourceRange {
  const startIndex = node.getStart(sourceFile);
  const endIndex = node.getEnd();
  const start = sourceFile.getLineAndCharacterOfPosition(startIndex);
  const end = sourceFile.getLineAndCharacterOfPosition(endIndex);
  return {
    filePath: sourceFile.fileName,
    startLine: start.line + 1,
    startColumn: start.character,
    endLine: end.line + 1,
    endColumn: end.character,
    startIndex,
    endIndex,
  };
}
