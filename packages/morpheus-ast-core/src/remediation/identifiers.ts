/**
 * identifiers.ts: collects declared names inside a function and picks a fresh identifier.
 */

import * as ts from "typescript";
import type { FunctionLikeNode } from "./unusedVariable.js";

function collectBindingNames(name: ts.BindingName, into: Set<string>): void {
  if (ts.isIdentifier(name)) {
    into.add(name.text);
    return;
  }
  for (const element of name.elements) {
    if (ts.isBindingElement(element)) {
      collectBindingNames(element.name, into);
    }
  }
}

/** Collects every name declared anywhere in the function: parameters, locals, nested functions, classes. */
export function collectDeclaredNames(functionNode: FunctionLikeNode): Set<string> {
  const names = new Set<string>();
  for (const parameter of functionNode.parameters) {
    collectBindingNames(parameter.name, names);
  }
  const visit = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node)) {
      collectBindingNames(node.name, names);
    } else if (
      (ts.isFunctionDeclaration(node) ||
        ts.isFunctionExpression(node) ||
        ts.isClassDeclaration(node) ||
        ts.isClassExpression(node)) &&
      node.name != null
    ) {
      names.add(node.name.text);
    }
    if (
      (ts.isFunctionDeclaration(node) ||
        ts.isFunctionExpression(node) ||
        ts.isArrowFunction(node) ||
        ts.isMethodDeclaration(node)) &&
      node !== functionNode
    ) {
      for (const parameter of node.parameters) {
        collectBindingNames(parameter.name, names);
      }
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(functionNode, visit);
  return names;
}

export function chooseIdentifier(taken: ReadonlySet<string>): string {
  if (!taken.has("error")) return "error";
  let counter = 2;
  while (taken.has(`error${counter}`)) {
    counter += 1;
  }
  return `error${counter}`;
}
