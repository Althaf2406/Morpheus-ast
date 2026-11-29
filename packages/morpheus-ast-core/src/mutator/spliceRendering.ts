/**
 * mutator/spliceRendering.ts
 *
 * Markdown rendering of splice lists for the bugfix spec generator.
 *
 * Governance (.kiro/steering/00-skeleton-isolation.md):
 *   - Zero domain-specific vocabulary
 *   - Zero `any` types
 *   - Zero UI framework imports
 */

import type { SpliceRange } from "../contracts.js";

/**
 * Wraps code in a fence longer than any run of backticks inside it, so text that came from a
 * model (or anywhere else) cannot close the block early and inject markdown.
 */
function fenced(code: string): string {
  const longest = (code.match(/`+/g) ?? []).reduce((max, run) => Math.max(max, run.length), 0);
  const fence = "`".repeat(Math.max(3, longest + 1));
  return `${fence}typescript\n${code}\n${fence}`;
}

/** Collapses whitespace, including newlines, so text stays on one markdown line. */
function oneLine(text: string): string {
  return text.split(/\s+/).filter((part) => part.length > 0).join(" ");
}
/** A splice that only inserts whitespace: it adds no code and removes none. */
function isWhitespaceInsertion(splice: SpliceRange): boolean {
  return splice.startIndex === splice.endIndex && splice.replacement.length > 0 && splice.replacement.trim() === "";
}
/** One summary entry for all whitespace-only splices of one file. */
function whitespaceSummary(splices: readonly SpliceRange[]): string {
  const first = splices[0]!;
  const start = Math.min(...splices.map((s) => s.startIndex));
  const end = Math.max(...splices.map((s) => s.endIndex));
  const characters = splices.reduce((sum, s) => sum + s.replacement.length, 0);
  return (
    `### Whitespace-only splices: ${splices.length} insertion${splices.length === 1 ? "" : "s"}\n` +
    `- **File**: \`${first.filePath}\`\n` +
    `- **Range**: bytes \`[${start}, ${end})\` (${characters} whitespace characters inserted, no code added or removed)`
  );
}
/**
 * Splices with code are listed one by one and numbered. Whitespace-only insertions are merged
 * into one summary entry per file, placed where that file's first such splice stood.
 */
export function renderSplices(splices: readonly SpliceRange[]): string {
  if (splices.length === 0) return "_No automated patch available. Manual intervention required._";
  const whitespaceByFile = new Map<string, SpliceRange[]>();
  for (const splice of splices) {
    if (!isWhitespaceInsertion(splice)) continue;
    const group = whitespaceByFile.get(splice.filePath);
    if (group === undefined) whitespaceByFile.set(splice.filePath, [splice]);
    else group.push(splice);
  }
  const entries: string[] = [];
  const summarised = new Set<string>();
  let number = 0;
  for (const splice of splices) {
    if (isWhitespaceInsertion(splice)) {
      if (summarised.has(splice.filePath)) continue;
      summarised.add(splice.filePath);
      entries.push(whitespaceSummary(whitespaceByFile.get(splice.filePath)!));
      continue;
    }
    number += 1;
    entries.push(
      `### Splice ${number}: ${oneLine(splice.description)}\n` +
        `- **File**: \`${splice.filePath}\`\n` +
        `- **Range**: bytes \`[${splice.startIndex}, ${splice.endIndex})\`\n` +
        "- **Replacement**:\n" +
        fenced(splice.replacement)
    );
  }
  return entries.join("\n\n");
}
