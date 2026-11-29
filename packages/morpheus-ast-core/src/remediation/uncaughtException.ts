/**
 * uncaughtException.ts: plans a try/catch wrapper that rethrows with context.
 *
 * The original body is wrapped by pure insertions: one splice per non-blank body line that adds a
 * single indentation level, one that opens the try block on its own line (it rewrites the first
 * line's leading whitespace with itself), and one zero-width splice that closes the block. No
 * original character is removed. When the body does not occupy its own lines (for example a
 * one-line body) a two-splice layout is used instead. The catch clause only throws: no return statement and no
 * fallback value is emitted, for void, value-returning and async functions alike. The planner
 * reads no file, environment variable or configuration.
 */

import * as ts from "typescript";
import type { MutationRequest, SecurityScanResult, SpliceRange } from "../contracts.js";
import type { FunctionLikeNode } from "./unusedVariable.js";
import { computeFunctionNames } from "../topology/naming.js";
import { chooseIdentifier, collectDeclaredNames } from "./identifiers.js";
import { collectMultiLineTokens, detectIndentUnit, leadingWhitespaceOf, lineEndOf, lineStartOf } from "./textLayout.js";

export { chooseIdentifier, collectDeclaredNames } from "./identifiers.js";
export { detectIndentUnit, leadingWhitespaceOf, lineStartOf } from "./textLayout.js";

export function planUncaughtExceptionFix(
  sourceFile: ts.SourceFile,
  functionNode: FunctionLikeNode,
  finding: SecurityScanResult,
  errorCause: boolean
): MutationRequest | null {
  const body = functionNode.body;
  if (body === undefined || !ts.isBlock(body) || body.statements.length === 0) {
    return null;
  }
  const first = body.statements[0];
  const last = body.statements[body.statements.length - 1];
  if (first === undefined || last === undefined) return null;
  const text = sourceFile.text;
  const functionName = computeFunctionNames(sourceFile).get(functionNode) ?? "function";
  const id = chooseIdentifier(collectDeclaredNames(functionNode));
  const throwStatement = errorCause
    ? `throw new Error("${functionName} failed", { cause: ${id} });`
    : `throw new Error(\`${functionName} failed: \${String(${id})}\`);`;

  const openStart = first.getStart(sourceFile);
  const closeEnd = last.getEnd();
  const firstLineStart = lineStartOf(text, openStart);
  const lastLineEnd = lineEndOf(text, closeEnd);
  const headerIndent = leadingWhitespaceOf(text, lineStartOf(text, functionNode.getStart(sourceFile)));
  const bodyIndent = leadingWhitespaceOf(text, firstLineStart);
  const startsOwnLine = text.slice(firstLineStart, openStart) === bodyIndent;
  const trailing = text.slice(closeEnd, lastLineEnd).trim();
  const endsOwnLine = trailing === "" || trailing.startsWith("//");

  if (!startsOwnLine || !endsOwnLine || firstLineStart <= body.getStart(sourceFile)) {
    return planInlineLayout(finding, functionName, id, throwStatement, openStart, closeEnd, headerIndent);
  }

  const newline = text.includes("\r\n") ? "\r\n" : "\n";
  const unit = detectIndentUnit(text, bodyIndent, headerIndent);
  const protectedRanges = collectMultiLineTokens(body, sourceFile);
  const splices: SpliceRange[] = [];

  splices.push({
    filePath: finding.filePath,
    startIndex: lastLineEnd,
    endIndex: lastLineEnd,
    replacement:
      `${newline}${bodyIndent}} catch (${id}) {` +
      `${newline}${bodyIndent}${unit}${throwStatement}` +
      `${newline}${bodyIndent}}`,
    description: `Close try block and rethrow with context in ${functionName}`,
  });

  // Walk the body lines from the last to the first so the batch stays in descending order.
  const lineStarts: number[] = [];
  for (let at = firstLineStart; at < lastLineEnd; ) {
    lineStarts.push(at);
    const newlineAt = text.indexOf("\n", at);
    if (newlineAt === -1) break;
    at = newlineAt + 1;
  }
  for (let index = lineStarts.length - 1; index >= 0; index--) {
    const lineStart = lineStarts[index];
    if (lineStart === undefined) continue;
    const contentStart = lineStart + leadingWhitespaceOf(text, lineStart).length;
    if (index === 0) {
      splices.push({
        filePath: finding.filePath,
        startIndex: lineStart,
        endIndex: contentStart,
        replacement: `${bodyIndent}try {${newline}${bodyIndent}${unit}`,
        description: `Open try block on its own line and indent the first body line in ${functionName}`,
      });
      continue;
    }
    const blank = contentStart >= lineEndOf(text, lineStart);
    const insideToken = protectedRanges.some(([from, to]) => lineStart > from && lineStart < to);
    if (blank || insideToken) continue;
    splices.push({
      filePath: finding.filePath,
      startIndex: contentStart,
      endIndex: contentStart,
      replacement: unit,
      description: `Indent one level inside the try block of ${functionName}`,
    });
  }
  return { splices };
}

/** Layout for bodies that share a line with a brace: two zero-width insertions around the statements. */
function planInlineLayout(
  finding: SecurityScanResult,
  functionName: string,
  id: string,
  throwStatement: string,
  openStart: number,
  closeEnd: number,
  indent: string
): MutationRequest {
  const closeSplice: SpliceRange = {
    filePath: finding.filePath,
    startIndex: closeEnd,
    endIndex: closeEnd,
    replacement: `\n${indent}} catch (${id}) {\n${indent}  ${throwStatement}\n${indent}}`,
    description: `Close try block and rethrow with context in ${functionName}`,
  };
  const openSplice: SpliceRange = {
    filePath: finding.filePath,
    startIndex: openStart,
    endIndex: openStart,
    replacement: "try {\n",
    description: `Open try block around the body of ${functionName}`,
  };
  return { splices: [closeSplice, openSplice] };
}
