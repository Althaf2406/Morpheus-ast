/**
 * textLayout.ts: line, indentation and multi-line token helpers over raw source text.
 */

import * as ts from "typescript";

const LEADING_WHITESPACE = /^[ \t]*/;
const MULTI_LINE_FALLBACK_UNIT = "  ";

export function lineStartOf(text: string, position: number): number {
  return text.lastIndexOf("\n", position - 1) + 1;
}

export function lineEndOf(text: string, position: number): number {
  const newline = text.indexOf("\n", position);
  const end = newline === -1 ? text.length : newline;
  return end > position && text[end - 1] === "\r" ? end - 1 : end;
}

export function leadingWhitespaceOf(text: string, lineStart: number): string {
  return LEADING_WHITESPACE.exec(text.slice(lineStart, lineEndOf(text, lineStart)))?.[0] ?? "";
}

/** One indentation level: a tab, or 2 or 4 spaces, inferred from the source. */
export function detectIndentUnit(text: string, bodyIndent: string, headerIndent: string): string {
  if (bodyIndent.includes("\t")) return "\t";
  const difference = bodyIndent.length - headerIndent.length;
  if (difference === 2 || difference === 4) return " ".repeat(difference);
  let narrowest = Number.POSITIVE_INFINITY;
  for (const line of text.split("\n")) {
    const spaces = leadingWhitespaceOf(line, 0);
    const rest = line.slice(spaces.length);
    if (spaces.length > 0 && !spaces.includes("\t") && rest !== "" && !rest.startsWith("*")) {
      narrowest = Math.min(narrowest, spaces.length);
    }
  }
  if (narrowest === 2 || narrowest === 4) return " ".repeat(narrowest);
  return MULTI_LINE_FALLBACK_UNIT;
}

/** Ranges of tokens whose line breaks are part of their value; indenting inside them would change it. */
export function collectMultiLineTokens(body: ts.Block, sourceFile: ts.SourceFile): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  const visit = (node: ts.Node): void => {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateExpression(node) ||
      ts.isJsxText(node)
    ) {
      const start = node.getStart(sourceFile);
      if (sourceFile.text.slice(start, node.getEnd()).includes("\n")) {
        ranges.push([start, node.getEnd()]);
      }
      return;
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(body, visit);
  return ranges;
}
