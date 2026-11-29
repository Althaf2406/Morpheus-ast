/**
 * varDeclaration.ts: plans the conversion of a `var` statement to `const` or `let`.
 *
 * The plan is a single splice over the `var` keyword token. Reassignment is recomputed from the
 * fresh source file, so the planner does not depend on any earlier analysis result.
 */

import * as ts from "typescript";
import type { MutationRequest, SecurityScanResult } from "../contracts.js";
import { collectVarDeclarationFacts } from "../topology/varDeclaration.js";
import { walkScope } from "../topology/varScope.js";
import type { FunctionLikeNode } from "./unusedVariable.js";

/** The `var` statement that starts at the finding's start offset, within the function scope. */
function locateStatement(
  sourceFile: ts.SourceFile,
  functionNode: FunctionLikeNode,
  startIndex: number
): ts.VariableStatement | null {
  let located: ts.VariableStatement | null = null;
  walkScope(functionNode, (node) => {
    if (located === null && ts.isVariableStatement(node) && node.getStart(sourceFile) === startIndex) {
      located = node;
    }
  });
  return located;
}

export function planVarDeclarationFix(
  sourceFile: ts.SourceFile,
  functionNode: FunctionLikeNode,
  finding: SecurityScanResult
): MutationRequest | null {
  const startIndex = finding.range.startIndex;
  const statement = locateStatement(sourceFile, functionNode, startIndex);
  if (statement === null) return null;

  const keyword = statement.declarationList
    .getChildren(sourceFile)
    .find((child) => child.kind === ts.SyntaxKind.VarKeyword);
  if (keyword === undefined) return null;

  // A statement the collector skips is not safe to convert, so no plan is produced for it.
  const fact = collectVarDeclarationFacts(functionNode, sourceFile).find(
    (candidate) => candidate.range.startIndex === startIndex
  );
  if (fact === undefined) return null;

  const replacement = fact.isReassigned ? "let" : "const";
  return {
    splices: [
      {
        filePath: finding.filePath,
        startIndex: keyword.getStart(sourceFile),
        endIndex: keyword.getEnd(),
        replacement,
        description: `Replace var with ${replacement}`,
      },
    ],
  };
}
