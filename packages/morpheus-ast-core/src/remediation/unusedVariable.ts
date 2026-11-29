/**
 * unusedVariable.ts: plans the removal of a declared-but-unused variable.
 *
 * Every offset comes from the TypeScript AST (getStart / getEnd / getFullStart of nodes).
 * Replacement text is built only as the `replacement` field of a splice. No regular
 * expressions are used, and no text is rewritten outside the declaration being removed.
 */

import * as ts from "typescript";
import type { MutationRequest, SecurityScanResult } from "../contracts.js";
import { planCatchBindingRemoval } from "./catchBindingRemoval.js";
import type { NamedDeclaration } from "./catchBindingRemoval.js";
import { planDeclarationRemoval } from "./declarationRemoval.js";

export type FunctionLikeNode =
  | ts.FunctionDeclaration
  | ts.FunctionExpression
  | ts.ArrowFunction
  | ts.MethodDeclaration;

/** True when the initializer contains, at any depth, an expression that may have an effect. */
export function isSideEffectInitializer(initializer: ts.Expression): boolean {
  let found = false;
  const visit = (node: ts.Node): void => {
    if (found) return;
    if (
      ts.isCallExpression(node) ||
      ts.isNewExpression(node) ||
      ts.isAwaitExpression(node)
    ) {
      found = true;
      return;
    }
    if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
      node.operatorToken.kind <= ts.SyntaxKind.LastAssignment
    ) {
      found = true;
      return;
    }
    if (
      (ts.isPrefixUnaryExpression(node) || ts.isPostfixUnaryExpression(node)) &&
      (node.operator === ts.SyntaxKind.PlusPlusToken ||
        node.operator === ts.SyntaxKind.MinusMinusToken)
    ) {
      found = true;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(initializer);
  return found;
}

function collectDeclarators(functionNode: FunctionLikeNode): NamedDeclaration[] {
  const result: NamedDeclaration[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      result.push(node as NamedDeclaration);
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(functionNode, visit);
  return result;
}

const TITLE_PREFIX = "Unused variable: ";
const DESCRIPTION_PREFIX = 'Variable "';

/**
 * The variable name an analysis finding carries in its own text. Findings produced by the
 * engine's analysis span the whole function, so the name is only in the title
 * (`Unused variable: <name>`) and the description (`Variable "<name>" is declared ...`).
 * This reads finding metadata, not source text.
 */
function nameFromFinding(finding: SecurityScanResult): string | null {
  if (finding.title.startsWith(TITLE_PREFIX)) {
    const fromTitle = finding.title.slice(TITLE_PREFIX.length);
    if (fromTitle.length > 0) return fromTitle;
  }
  if (finding.description.startsWith(DESCRIPTION_PREFIX)) {
    const close = finding.description.indexOf('"', DESCRIPTION_PREFIX.length);
    if (close > DESCRIPTION_PREFIX.length) {
      return finding.description.slice(DESCRIPTION_PREFIX.length, close);
    }
  }
  return null;
}

/**
 * Picks the declarator the finding points at: first by the name node's offset, then by the
 * variable name carried in the finding text (analysis findings span the whole function), then
 * by the smallest declarator span containing the offset, then by the identifier text at the range.
 */
function locateDeclarator(
  sourceFile: ts.SourceFile,
  functionNode: FunctionLikeNode,
  finding: SecurityScanResult
): NamedDeclaration | null {
  const declarators = collectDeclarators(functionNode);
  const start = finding.range.startIndex;
  const end = finding.range.endIndex;

  const byNameStart = declarators.find((d) => d.name.getStart(sourceFile) === start);
  if (byNameStart !== undefined) return byNameStart;

  const wanted = nameFromFinding(finding);
  if (wanted !== null) {
    const matches = declarators.filter((d) => d.name.text === wanted);
    // Several declarators with one name make the target ambiguous: no safe plan.
    return matches.length === 1 ? matches[0]! : null;
  }

  let tightest: NamedDeclaration | null = null;
  for (const d of declarators) {
    if (d.getStart(sourceFile) <= start && start < d.getEnd()) {
      if (
        tightest === null ||
        d.getEnd() - d.getStart(sourceFile) < tightest.getEnd() - tightest.getStart(sourceFile)
      ) {
        tightest = d;
      }
    }
  }
  if (tightest !== null) return tightest;

  if (end > start && end <= sourceFile.text.length) {
    const text = sourceFile.text.slice(start, end);
    return declarators.find((d) => d.name.text === text) ?? null;
  }
  return null;
}

export function planUnusedVariableFix(
  sourceFile: ts.SourceFile,
  functionNode: FunctionLikeNode,
  finding: SecurityScanResult
): MutationRequest | null {
  const declarator = locateDeclarator(sourceFile, functionNode, finding);
  if (declarator === null) return null;

  const list = declarator.parent;
  if (ts.isCatchClause(list)) return planCatchBindingRemoval(sourceFile, list, declarator, finding);
  if (!ts.isVariableDeclarationList(list)) return null;

  const initializer = declarator.initializer;
  const hasEffect = initializer !== undefined && isSideEffectInitializer(initializer);
  return planDeclarationRemoval(sourceFile, declarator, list, finding, hasEffect);
}
