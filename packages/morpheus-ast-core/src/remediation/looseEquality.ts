/**
 * looseEquality.ts: plans the strict-operator replacement for loose comparisons.
 *
 * One splice is emitted per counted operator token (`==` becomes `===`, `!=` becomes `!==`).
 * Comparisons against the literal `null` are never counted, so they are never touched. Every
 * offset comes from the TypeScript AST, and each splice covers the operator token only.
 */

import * as ts from "typescript";
import type { MutationRequest, SecurityScanResult, SpliceRange } from "../contracts.js";
import { collectLooseEqualityOperators } from "../topology/looseEquality.js";
import type { FunctionLikeNode } from "./unusedVariable.js";

export function planLooseEqualityFix(
  sourceFile: ts.SourceFile,
  functionNode: FunctionLikeNode,
  finding: SecurityScanResult
): MutationRequest | null {
  const splices: SpliceRange[] = [];
  for (const token of collectLooseEqualityOperators(functionNode)) {
    const strict = token.kind === ts.SyntaxKind.EqualsEqualsToken;
    splices.push({
      filePath: finding.filePath,
      startIndex: token.getStart(sourceFile),
      endIndex: token.getEnd(),
      replacement: strict ? "===" : "!==",
      description: strict ? "Replace == with ===" : "Replace != with !==",
    });
  }
  if (splices.length === 0) return null;
  return { splices };
}
