import type { SecurityScanResult } from "morpheus-ast-core";
import { ansi } from "../style/color.js";
import { colorSeverity } from "../style/severityColor.js";
import { truncate } from "../style/width.js";
import type { ScanRun } from "./runScan.js";
import { categoryLabel, shortId } from "./labels.js";
import { countBySeverity } from "./scanHelpers.js";
const SEVERITY_ORDER = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"] as const;
const FIX_MARKER = "[fix available]";
const SHORT_MARKER = "[fix]";
const REASON_PATTERN = /\(([^()]+(?:\([^()]*\)[^()]*)*)\)\.(?: Cyclomatic complexity: \d+\.)?$/;
/** The specific reason from a finding description, or its title when there is none. */
export function findingReason(f: SecurityScanResult): string {
  return REASON_PATTERN.exec(f.description)?.[1] ?? f.title;
}
const MIN_NAME = 12;
function functionName(run: ScanRun, f: SecurityScanResult): string {
  if (f.functionId === null) return "(file)";
  return run.functionNames.get(f.functionId) ?? f.functionId;
}
interface Cells {
  readonly head: string; // short id and two spaces
  readonly severity: string;
  readonly name: string;
  readonly middle: string; // category and file:line, never truncated
  readonly reason: string;
}
/** Shortens the function name first (down to MIN_NAME), then the reason, to fit `room`. */
function shrink(name: string, reason: string, room: number): { name: string; reason: string } {
  if (name.length + reason.length <= room) return { name, reason };
  const nameLen = Math.min(name.length, Math.max(MIN_NAME, room - reason.length));
  return { name: truncate(name, nameLen), reason: truncate(reason, Math.max(0, room - nameLen)) };
}
/** Lays out one row, trying the long fix marker, then the short one. */
function layout(c: Cells, fixable: boolean, width: number): string {
  const markers = fixable ? [` ${FIX_MARKER}`, ` ${SHORT_MARKER}`] : [""];
  const fixed = c.head.length + c.severity.length + 2 + 2 + c.middle.length;
  const build = (marker: string): string => {
    const cells = shrink(c.name, c.reason, width - fixed - marker.length);
    return `${c.head}${c.severity}  ${cells.name}  ${c.middle}${cells.reason}${marker}`;
  };
  const whole = markers.find((m) => fixed + c.name.length + c.reason.length + m.length <= width);
  const line = build(whole ?? markers[markers.length - 1] ?? "");
  return line.length <= width ? line : truncate(line, width);
}
/** One findings-table row: short id, severity, function, category, file:line, reason, fix marker. */
export function findingRow(run: ScanRun, f: SecurityScanResult, color: boolean, width: number): string {
  const cells: Cells = {
    head: `${shortId(f.findingId)}  `,
    severity: f.severity,
    name: functionName(run, f),
    middle: `${categoryLabel(f.category)}  ${f.filePath}:${f.range.startLine}  `,
    reason: findingReason(f),
  };
  const line = layout(cells, run.fixAvailable.has(f.findingId), width);
  const end = cells.head.length + f.severity.length;
  if (line.length < end) return line;
  const label = colorSeverity(f.severity, line.slice(cells.head.length, end), color);
  return `${line.slice(0, cells.head.length)}${label}${line.slice(end)}`;
}
/** Colored closing line: totals, auto-fixable count and the next step. */
export function footerLine(run: ScanRun, color: boolean): string {
  const total = run.findings.length;
  const counts = countBySeverity(run.findings);
  const parts = SEVERITY_ORDER.filter((s) => counts[s] > 0).map((s) =>
    colorSeverity(s, `${counts[s]} ${s.toLowerCase()}`, color)
  );
  const fixable = run.findings.filter((f) => run.fixAvailable.has(f.findingId)).length;
  const sep = ansi("2", " · ", color);
  const items = [`${ansi("1", `${total} findings`, color)} (${parts.join(", ")})`];
  items.push(ansi("32", `${fixable} auto-fixable`, color));
  if (fixable > 0) items.push(ansi("2", "run `morpheus fix` to preview", color));
  return items.join(sep);
}
