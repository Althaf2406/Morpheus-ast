import * as ts from "typescript";
import type { FunctionNode, CallEdge } from "../contracts.js";
import { getSourceRange } from "./sourceRange.js";

/**
 * Resolves a called name to a function id. A function in the same file wins;
 * otherwise a name is resolved globally only when exactly one function has it,
 * so ambiguous names never create a wrong edge.
 */
function resolveCallee(
  name: string,
  sameFile: ReadonlyMap<string, string>,
  globalByName: ReadonlyMap<string, readonly string[]>
): string | undefined {
  const local = sameFile.get(name);
  if (local !== undefined) return local;
  const candidates = globalByName.get(name);
  return candidates !== undefined && candidates.length === 1 ? candidates[0] : undefined;
}

export function extractCallEdges(
  sourceFile: ts.SourceFile,
  functions: readonly FunctionNode[],
  startCounter: number,
  globalByName: ReadonlyMap<string, readonly string[]>
): CallEdge[] {
  const edges: CallEdge[] = [];
  let counter = startCounter;

  // Build a name → id map for fast lookup
  const nameToId = new Map<string, string>();
  for (const fn of functions) {
    nameToId.set(fn.name, fn.id);
  }

  // For each function, find all call expressions inside it
  for (const callerFn of functions) {
    const callerNode = findNodeById(sourceFile, callerFn);
    if (callerNode == null) continue;

    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node)) {
        const calleeName = getCalleeName(node);
        const calleeId =
          calleeName != null ? resolveCallee(calleeName, nameToId, globalByName) : undefined;
        if (calleeId != null && calleeId !== callerFn.id) {
          const callSite = getSourceRange(node, sourceFile, callerFn.filePath);
          edges.push({
            id: `edge:${counter++}`,
            callerId: callerFn.id,
            calleeId,
            callSite,
            isCyclic: false, // set later
          });
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(callerNode);
  }

  return edges;
}

function getCalleeName(callExpr: ts.CallExpression): string | null {
  const expr = callExpr.expression;
  if (ts.isIdentifier(expr)) return expr.text;
  if (ts.isPropertyAccessExpression(expr) && ts.isIdentifier(expr.name)) {
    return expr.name.text;
  }
  return null;
}

function findNodeById(
  sourceFile: ts.SourceFile,
  fn: FunctionNode
): ts.Node | null {
  // Find the function node at the recorded start index
  let found: ts.Node | null = null;
  const visit = (node: ts.Node): void => {
    if (found != null) return;
    if (
      (ts.isFunctionDeclaration(node) ||
        ts.isFunctionExpression(node) ||
        ts.isArrowFunction(node) ||
        ts.isMethodDeclaration(node)) &&
      node.getStart(sourceFile) === fn.range.startIndex
    ) {
      found = node;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}
