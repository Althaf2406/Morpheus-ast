/**
 * emptyCatch.ts: plans a rethrow inside an empty catch clause.
 *
 * Every splice is a zero-width insertion, so no original character is removed. One splice puts a
 * `throw new Error(...)` just inside the opening brace of the block. When the clause has no
 * binding, a second splice adds one right after the `catch` keyword. The planner reads no file,
 * environment variable or configuration.
 */

import * as ts from "typescript";
import type { MutationRequest, SecurityScanResult, SpliceRange } from "../contracts.js";
import type { FunctionLikeNode } from "./unusedVariable.js";
import { computeFunctionNames } from "../topology/naming.js";
import {
  chooseIdentifier,
  collectDeclaredNames,
  detectIndentUnit,
  leadingWhitespaceOf,
  lineStartOf,
} from "./uncaughtException.js";

const CATCH_KEYWORD_LENGTH = "catch".length;

function locateClause(sourceFile: ts.SourceFile, offset: number): ts.CatchClause | null {
  let found: ts.CatchClause | null = null;
  const visit = (node: ts.Node): void => {
    if (found !== null) return;
    if (ts.isCatchClause(node) && node.getStart(sourceFile) === offset) {
      found = node;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}

export function planEmptyCatchFix(
  sourceFile: ts.SourceFile,
  functionNode: FunctionLikeNode,
  finding: SecurityScanResult,
  errorCause: boolean
): MutationRequest | null {
  const clause = locateClause(sourceFile, finding.range.startIndex);
  if (clause === null || clause.block.statements.length !== 0) return null;
  const binding = clause.variableDeclaration;
  if (binding !== undefined && !ts.isIdentifier(binding.name)) return null;

  const text = sourceFile.text;
  const functionName = computeFunctionNames(sourceFile).get(functionNode) ?? "function";
  const id =
    binding !== undefined && ts.isIdentifier(binding.name)
      ? binding.name.text
      : chooseIdentifier(collectDeclaredNames(functionNode));
  const throwStatement = errorCause
    ? `throw new Error("${functionName} failed", { cause: ${id} });`
    : `throw new Error(\`${functionName} failed: \${String(${id})}\`);`;

  const clauseStart = clause.getStart(sourceFile);
  const clauseIndent = leadingWhitespaceOf(text, lineStartOf(text, clauseStart));
  const unit = detectIndentUnit(text, clauseIndent, clauseIndent);
  const newline = text.includes("\r\n") ? "\r\n" : "\n";
  const braceEnd = clause.block.getStart(sourceFile) + 1;
  const closeStart = clause.block.getEnd() - 1;
  const sameLineClose = !text.slice(braceEnd, closeStart).includes("\n") &&
    text.slice(braceEnd, closeStart).trim() === "";

  const splices: SpliceRange[] = [
    {
      filePath: finding.filePath,
      startIndex: braceEnd,
      endIndex: braceEnd,
      replacement:
        `${newline}${clauseIndent}${unit}${throwStatement}` + (sameLineClose ? `${newline}${clauseIndent}` : ""),
      description: `Rethrow with context inside the empty catch of ${functionName}`,
    },
  ];
  if (binding === undefined) {
    const at = clauseStart + CATCH_KEYWORD_LENGTH;
    splices.push({
      filePath: finding.filePath,
      startIndex: at,
      endIndex: at,
      replacement: ` (${id})`,
      description: `Bind the caught error as ${id} in ${functionName}`,
    });
  }
  return { splices };
}
