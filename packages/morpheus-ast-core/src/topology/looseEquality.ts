/**
 * topology/looseEquality.ts
 *
 * Counts loose equality comparisons (`==` / `!=`) in a function. A comparison with the literal
 * `null` as either operand is excluded, because `x == null` is the idiomatic check for
 * null-or-undefined. Nested functions are analysed on their own, so their comparisons never
 * count for the enclosing function.
 */
import * as ts from "typescript";
import { isFunctionLike } from "./naming.js";

function isNullLiteral(expr: ts.Expression): boolean {
  let current = expr;
  while (ts.isParenthesizedExpression(current)) current = current.expression;
  return current.kind === ts.SyntaxKind.NullKeyword;
}

/**
 * The operator tokens of every counted loose comparison inside `fnNode`, in source order.
 * Shared by the fact collector and the remediation planner so both see the same set.
 */
export function collectLooseEqualityOperators(fnNode: ts.Node): ts.BinaryOperatorToken[] {
  const operators: ts.BinaryOperatorToken[] = [];
  const visit = (node: ts.Node): void => {
    if (isFunctionLike(node) || ts.isConstructorDeclaration(node) || ts.isAccessor(node)) return;
    if (ts.isBinaryExpression(node)) {
      const kind = node.operatorToken.kind;
      if (
        (kind === ts.SyntaxKind.EqualsEqualsToken || kind === ts.SyntaxKind.ExclamationEqualsToken) &&
        !isNullLiteral(node.left) &&
        !isNullLiteral(node.right)
      ) {
        operators.push(node.operatorToken);
      }
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(fnNode, visit);
  return operators;
}

/** Counts `==`/`!=` comparisons in a function, excluding any operand that is the literal `null`. */
export function collectLooseEqualityFacts(fnNode: ts.Node): number {
  return collectLooseEqualityOperators(fnNode).length;
}
