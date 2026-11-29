import type * as ts from "typescript";
import type { SourceRange } from "../contracts.js";

export function getSourceRange(
  node: ts.Node,
  sourceFile: ts.SourceFile,
  filePath: string
): SourceRange {
  const start = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
  const end = sourceFile.getLineAndCharacterOfPosition(node.getEnd());
  return {
    filePath,
    startLine: start.line + 1,
    startColumn: start.character,
    endLine: end.line + 1,
    endColumn: end.character,
    startIndex: node.getStart(sourceFile),
    endIndex: node.getEnd(),
  };
}
