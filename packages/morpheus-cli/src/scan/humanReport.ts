import type { FindingSeverity } from "morpheus-ast-core";
import { ansi } from "../style/color.js";
import { DEFAULT_WIDTH } from "../style/width.js";
import { findingRow, footerLine } from "./findingRows.js";
import { topSection } from "./topSection.js";
import type { ScanRun } from "./runScan.js";
import { sortFindings } from "./ordering.js";

const SEVERITIES: readonly FindingSeverity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];

function header(run: ScanRun, color: boolean): string {
  const title = ansi("1", `${run.engineName} ${run.engineVersion}`, color);
  return `${title} (${run.durationMs} ms)`;
}

function summaryLine(run: ScanRun): string {
  const counts = SEVERITIES.map((s) => `${run.functionsBySeverityCounts[s]} ${s}`).join(", ");
  const { files, functions, edges, circularDeps } = run.totals;
  return (
    `Files analyzed: ${files}, skipped: ${run.skipped.length}, functions: ${functions}, ` +
    `call edges: ${edges}, circular dependencies: ${circularDeps}. Findings: ${counts}.`
  );
}

function findingsSection(run: ScanRun, color: boolean, width: number): readonly string[] {
  if (run.findings.length === 0) return ["No findings were detected."];
  const rows = sortFindings(run.findings).map((f) => findingRow(run, f, color, width));
  return ["Findings:", ...rows];
}
function skippedSection(run: ScanRun): readonly string[] {
  if (run.skipped.length === 0) return [];
  const rows = run.skipped.map((s) => `  ${s.path}  (${s.reason})`);
  return ["", "Skipped files:", ...rows];
}

/** Renders the human-readable scan report. Pure: all styling is gated by `color`. */
export function renderHumanReport(run: ScanRun, color: boolean, width: number = DEFAULT_WIDTH): string {
  const lines = [
    header(run, color),
    summaryLine(run),
    "",
    ...findingsSection(run, color, width),
    ...topSection(run, color, width),
    ...skippedSection(run),
    ...(run.findings.length > 0 ? ["", footerLine(run, color)] : []),
  ];
  return `${lines.join("\n")}\n`;
}
