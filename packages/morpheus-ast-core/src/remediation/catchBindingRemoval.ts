/**
 * catchBindingRemoval.ts: plans the removal of an unused catch binding.
 *
 * Every offset comes from the TypeScript AST. Replacement text is only the `replacement`
 * field of a splice.
 */

import * as ts from "typescript";
import type { MutationRequest, SecurityScanResult } from "../contracts.js";

export type NamedDeclaration = ts.VariableDeclaration & { readonly name: ts.Identifier };

/**
 * An unused catch binding becomes an optional catch binding: `catch (e) {` -> `catch {`.
 * The single splice covers the parenthesised binding and the blanks up to the block.
 */
export function planCatchBindingRemoval(
  sourceFile: ts.SourceFile,
  clause: ts.CatchClause,
  declarator: NamedDeclaration,
  finding: SecurityScanResult
): MutationRequest | null {
  const openParen = clause
    .getChildren(sourceFile)
    .find((child) => child.kind === ts.SyntaxKind.OpenParenToken);
  if (openParen === undefined) return null;
  return {
    splices: [
      {
        filePath: finding.filePath,
        startIndex: openParen.getStart(sourceFile),
        endIndex: clause.block.getStart(sourceFile),
        replacement: "",
        description: `Remove unused catch binding "${declarator.name.text}"`,
      },
    ],
  };
}
