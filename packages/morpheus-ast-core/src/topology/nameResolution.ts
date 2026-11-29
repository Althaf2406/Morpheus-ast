/**
 * topology/nameResolution.ts
 *
 * Helpers that derive a name for a function-like node from its declaration or the place it is
 * assigned to or passed into. Used by naming.ts, which applies the ordering and uniqueness rules.
 */
import * as ts from "typescript";
import type { FunctionLike } from "./naming.js";

const MAX_NAME_LENGTH = 48;

/** Keeps names printable and safe to embed in quoted text. */
export function clean(text: string): string {
  let out = "";
  for (const ch of text) {
    if (/[\p{L}\p{N}_$.#@ -]/u.test(ch)) out += ch;
  }
  out = out.trim();
  return out.length > MAX_NAME_LENGTH ? out.slice(0, MAX_NAME_LENGTH) : out;
}

function propertyNameText(name: ts.PropertyName): string | null {
  if (ts.isIdentifier(name) || ts.isPrivateIdentifier(name)) return name.text;
  if (ts.isStringLiteralLike(name) || ts.isNumericLiteral(name)) return name.text;
  if (ts.isComputedPropertyName(name) && ts.isStringLiteralLike(name.expression)) {
    return name.expression.text;
  }
  return null;
}

/** Dotted text of an identifier / this / property-access chain, or null for anything else. */
function dottedText(expr: ts.Expression): string | null {
  if (ts.isIdentifier(expr)) return expr.text;
  if (expr.kind === ts.SyntaxKind.ThisKeyword) return "this";
  if (ts.isPropertyAccessExpression(expr) && ts.isIdentifier(expr.name)) {
    const left = dottedText(expr.expression);
    return left === null ? null : `${left}.${expr.name.text}`;
  }
  return null;
}

function skipWrappers(node: ts.Node): ts.Node {
  let current = node;
  while (
    current.parent != null &&
    (ts.isParenthesizedExpression(current.parent) ||
      ts.isAsExpression(current.parent) ||
      ts.isSatisfiesExpression(current.parent) ||
      ts.isNonNullExpression(current.parent) ||
      ts.isTypeAssertionExpression(current.parent))
  ) {
    current = current.parent;
  }
  return current;
}

/** A name from the node's own declaration or the place it is assigned to, or null when anonymous. */
export function directName(node: FunctionLike): string | null {
  if (ts.isFunctionDeclaration(node)) {
    if (node.name != null) return node.name.text;
    const isDefault = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword) ?? false;
    return isDefault ? "default export" : null;
  }
  if (ts.isMethodDeclaration(node)) return propertyNameText(node.name);
  const outer = skipWrappers(node);
  const parent = outer.parent;
  if (parent == null) return null;
  if (ts.isVariableDeclaration(parent) && parent.initializer === outer && ts.isIdentifier(parent.name)) {
    return parent.name.text;
  }
  if (ts.isPropertyAssignment(parent) && parent.initializer === outer) {
    return propertyNameText(parent.name);
  }
  if (ts.isPropertyDeclaration(parent) && parent.initializer === outer) {
    return propertyNameText(parent.name);
  }
  if (ts.isParameter(parent) && parent.initializer === outer && ts.isIdentifier(parent.name)) {
    return parent.name.text;
  }
  if (ts.isBindingElement(parent) && parent.initializer === outer && ts.isIdentifier(parent.name)) {
    return parent.name.text;
  }
  if (
    ts.isBinaryExpression(parent) &&
    parent.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
    parent.right === outer
  ) {
    const target = parent.left;
    if (ts.isIdentifier(target)) return target.text;
    if (ts.isPropertyAccessExpression(target)) {
      return dottedText(target) === "module.exports" ? "module.exports" : target.name.text;
    }
    return null;
  }
  if (ts.isExportAssignment(parent) && !parent.isExportEquals) return "default export";
  if (ts.isExportAssignment(parent)) return "module.exports";
  // A named function expression keeps its own name when nothing else names it.
  if (ts.isFunctionExpression(node) && node.name != null) return node.name.text;
  return null;
}

/** The callee text when the function is an argument of a call or `new`, e.g. "app.use" or "map". */
export function calleeOfArgument(node: FunctionLike): string | null {
  const outer = skipWrappers(node);
  const parent = outer.parent;
  if (parent == null) return null;
  if (!(ts.isCallExpression(parent) || ts.isNewExpression(parent))) return null;
  if (!parent.arguments?.some((a) => a === outer)) return null;
  const callee = parent.expression;
  const dotted = dottedText(callee);
  if (dotted !== null) return dotted;
  if (ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.name)) return callee.name.text;
  return null;
}

export function isImmediatelyInvoked(node: FunctionLike): boolean {
  const outer = skipWrappers(node);
  const parent = outer.parent;
  return parent != null && ts.isCallExpression(parent) && parent.expression === outer;
}
