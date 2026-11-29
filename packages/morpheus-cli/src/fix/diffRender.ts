import type { DiffHunk, DiffLine } from "morpheus-ast-core";
import { ansi } from "../style/color.js";
export interface DiffStyle {
  readonly color: boolean;
  readonly showWhitespace: boolean;
}
export const PLAIN_STYLE: DiffStyle = { color: false, showWhitespace: false };
const GREEN = "32";
const RED = "31";
const DIM = "2";
function renderLine(line: DiffLine, style: DiffStyle): readonly string[] {
  const { color } = style;
  switch (line.kind) {
    case "context":
      return [ansi(DIM, ` ${line.text}`, color)];
    case "removed":
      return [ansi(RED, `-${line.text}`, color)];
    case "added":
      return [ansi(GREEN, `+${line.text}`, color)];
    case "reindent":
      return [
        ansi(RED, `-${line.beforeText ?? ""}`, color),
        ansi(GREEN, `+${line.text}`, color),
      ];
  }
}
function summary(count: number, color: boolean): string {
  return ansi(DIM, `  ↳ re-indented ${count} ${count === 1 ? "line" : "lines"}`, color);
}
/** Renders hunk lines; runs of whitespace-only lines collapse into one neutral line. */
function renderLines(lines: readonly DiffLine[], style: DiffStyle): readonly string[] {
  const out: string[] = [];
  let run = 0;
  for (const line of lines) {
    if (line.kind === "reindent" && !style.showWhitespace) {
      run += 1;
      continue;
    }
    if (run > 0) out.push(summary(run, style.color));
    run = 0;
    out.push(...renderLine(line, style));
  }
  if (run > 0) out.push(summary(run, style.color));
  return out;
}
export function renderHunk(hunk: DiffHunk, style: DiffStyle): readonly string[] {
  const header = `@@ -${hunk.beforeStartLine},${hunk.beforeLineCount} +${hunk.afterStartLine},${hunk.afterLineCount} @@`;
  return [ansi("36", header, style.color), ...renderLines(hunk.lines, style)];
}
