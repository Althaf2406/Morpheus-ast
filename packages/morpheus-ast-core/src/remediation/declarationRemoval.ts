/**
 * declarationRemoval.ts: plans removal of an unused declarator from a variable statement.
 * Offsets come from the TypeScript AST; replacement text appears only in splice `replacement`.
 */

import * as ts from "typescript";
import type { MutationRequest, SecurityScanResult, SpliceRange } from "../contracts.js";
import type { NamedDeclaration } from "./catchBindingRemoval.js";

const NEWLINE = 10; // \n
const CARRIAGE_RETURN = 13; // \r
const SPACE = 32;
const TAB = 9;

function isStatementContainer(node: ts.Node): boolean {
  return (
    ts.isBlock(node) ||
    ts.isSourceFile(node) ||
    ts.isModuleBlock(node) ||
    ts.isCaseClause(node) ||
    ts.isDefaultClause(node)
  );
}

/** Start offset of the line containing `offset`, if only blanks precede `offset` on it. */
function blankLineStart(text: string, offset: number): number | null {
  let i = offset;
  while (i > 0) {
    const c = text.charCodeAt(i - 1);
    if (c === NEWLINE) return i;
    if (c !== SPACE && c !== TAB) return null;
    i -= 1;
  }
  return 0;
}

/** Offset just past the line break that follows `offset`, if only blanks sit between. */
function lineBreakEnd(text: string, offset: number): number | null {
  let i = offset;
  while (i < text.length) {
    const c = text.charCodeAt(i);
    if (c === NEWLINE) return i + 1;
    if (c === CARRIAGE_RETURN && text.charCodeAt(i + 1) === NEWLINE) return i + 2;
    if (c !== SPACE && c !== TAB) return null;
    i += 1;
  }
  return null;
}

function initializerStatementText(sourceFile: ts.SourceFile, init: ts.Expression): string {
  const text = init.getText(sourceFile);
  // An expression statement must not begin with `{`, `function` or `class`.
  const needsParens =
    ts.isObjectLiteralExpression(init) ||
    ts.isFunctionExpression(init) ||
    ts.isClassExpression(init) ||
    text.startsWith("{") ||
    text.startsWith("function") ||
    text.startsWith("class");
  return needsParens ? `(${text});` : `${text};`;
}

/**
 * Plans removal of `declarator` from its variable declaration list. `hasEffect` states whether
 * the declarator's initializer may have an effect, in which case it is kept as a statement.
 */
export function planDeclarationRemoval(
  sourceFile: ts.SourceFile,
  declarator: NamedDeclaration,
  list: ts.VariableDeclarationList,
  finding: SecurityScanResult,
  hasEffect: boolean
): MutationRequest | null {
  const statement = list.parent;
  if (!ts.isVariableStatement(statement) || !isStatementContainer(statement.parent)) {
    return null;
  }

  const text = sourceFile.text;
  const filePath = finding.filePath;
  const name = declarator.name.text;
  const initializer = declarator.initializer;
  const statementStart = statement.getStart(sourceFile);
  const statementEnd = statement.getEnd();
  const splices: SpliceRange[] = [];

  if (list.declarations.length === 1) {
    if (hasEffect && initializer !== undefined) {
      splices.push({
        filePath,
        startIndex: statementStart,
        endIndex: statementEnd,
        replacement: initializerStatementText(sourceFile, initializer),
        description: `Keep the initializer of unused variable "${name}" as a statement`,
      });
    } else {
      let startIndex = statementStart;
      let endIndex = statementEnd;
      const lineStart = blankLineStart(text, statementStart);
      const lineEnd = lineBreakEnd(text, statementEnd);
      if (lineStart !== null && lineEnd !== null) {
        startIndex = lineStart;
        endIndex = lineEnd;
      }
      splices.push({
        filePath,
        startIndex,
        endIndex,
        replacement: "",
        description: `Remove unused variable "${name}"`,
      });
    }
    return { splices };
  }

  const index = list.declarations.indexOf(declarator);
  const next = list.declarations[index + 1];
  const previous = list.declarations[index - 1];
  let removeStart: number;
  let removeEnd: number;
  if (next !== undefined) {
    removeStart = declarator.getStart(sourceFile);
    removeEnd = next.getStart(sourceFile);
  } else if (previous !== undefined) {
    removeStart = previous.getEnd();
    removeEnd = declarator.getEnd();
  } else {
    return null;
  }
  splices.push({
    filePath,
    startIndex: removeStart,
    endIndex: removeEnd,
    replacement: "",
    description: `Remove unused variable "${name}" from its declaration list`,
  });

  if (hasEffect && initializer !== undefined) {
    const lineStart = blankLineStart(text, statementStart);
    const indent = lineStart === null ? "" : text.slice(lineStart, statementStart);
    splices.push({
      filePath,
      startIndex: statementEnd,
      endIndex: statementEnd,
      replacement: `\n${indent}${initializerStatementText(sourceFile, initializer)}`,
      description: `Keep the initializer of unused variable "${name}" as a statement`,
    });
  }
  return { splices };
}
