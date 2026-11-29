import { ansi } from "../style/color.js";
import { truncate } from "../style/width.js";
import type { ScanRun } from "./runScan.js";
/** Formats a 0-1 score as a percentage with one decimal, for example 0.0901 -> "9.0%". */
export function formatPercent(score: number): string {
  return `${(score * 100).toFixed(1)}%`;
}
/** Aligned "Top 5 riskiest functions" block; empty when there are no ranked functions. */
export function topSection(run: ScanRun, color: boolean, width: number): readonly string[] {
  if (run.topFunctions.length === 0) return [];
  const rows = run.topFunctions.map((t) => ({
    name: t.name,
    where: `${t.filePath}:${t.line}`,
    pct: formatPercent(t.blastRadiusScore),
  }));
  const nameW = Math.max(...rows.map((r) => r.name.length));
  const whereW = Math.max(...rows.map((r) => r.where.length));
  const pctW = Math.max(...rows.map((r) => r.pct.length));
  const lines = rows.map((r, i) => {
    const text = `  ${i + 1}. ${r.name.padEnd(nameW)}  ${r.where.padEnd(whereW)}  ${r.pct.padStart(pctW)}`;
    return truncate(text, width);
  });
  return ["", ansi("1", "Top 5 riskiest functions:", color), ...lines];
}
