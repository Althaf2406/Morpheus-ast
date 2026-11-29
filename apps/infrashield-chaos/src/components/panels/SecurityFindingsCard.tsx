import type { CSSProperties } from "react";
import type { CityNode, CyberCityLayout } from "../../adapter.ts";
import { AlarmLog, type AlarmEntry } from "../../design/components/AlarmLog.tsx";
import { basename } from "./displayNames.ts";
import { findingLabel } from "./findingLabels.ts";
// --- Finding shape (real engine result) ---
export type Finding = CyberCityLayout["securityFindings"][number];
// --- Types ---
interface Props {
  readonly findings: readonly Finding[];
  /** Used to resolve function ids to names. */
  readonly nodes?: readonly CityNode[];
  /** When the analysis ran; defaults to the first time these findings were shown. */
  readonly analyzedAt?: Date;
}
const MAX_ROWS = 5;
const analysisTimes = new WeakMap<readonly Finding[], Date>();
// --- Helpers ---
/** HH:MM:SS in local time. */
export function formatClock(d: Date): string {
  const two = (n: number): string => String(n).padStart(2, "0");
  return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
}
function analysisTime(findings: readonly Finding[]): Date {
  const known = analysisTimes.get(findings);
  if (known !== undefined) return known;
  const now = new Date();
  analysisTimes.set(findings, now);
  return now;
}
/** Name of the function a finding belongs to: the node name, else the id's last segment. */
function functionName(functionId: string | null, names: ReadonlyMap<string, string>): string {
  if (functionId === null) return "-";
  const known = names.get(functionId);
  if (known !== undefined) return known;
  const sep = Math.max(functionId.lastIndexOf("::"), functionId.lastIndexOf(":"));
  return sep === -1 ? functionId : functionId.slice(sep + 1);
}
function toEntry(f: Finding, time: string, names: ReadonlyMap<string, string>): AlarmEntry {
  const label = findingLabel(f.category);
  return {
    id:           f.findingId,
    time,
    severity:     f.severity,
    functionName: functionName(f.functionId, names),
    fileLocation: `${basename(f.filePath)}:${f.range.startLine}`,
    fullLocation: `${f.filePath}:${f.range.startLine}`,
    detail:       label === null ? f.title : `${label}: ${f.title}`,
  };
}
// --- Styles ---
const CARD: CSSProperties = { padding: "4px 0" };
const HEADER: CSSProperties = {
  fontSize:      12,
  color:         "var(--is-muted)",
  letterSpacing: "0.08em",
  marginBottom:  4,
};
const OVERFLOW: CSSProperties = { fontSize: 11, color: "var(--is-muted)", marginTop: 4 };
// --- Component ---
export function SecurityFindingsCard({ findings, nodes = [], analyzedAt }: Props) {
  const time     = formatClock(analyzedAt ?? analysisTime(findings));
  const names    = new Map(nodes.map((n) => [n.id, n.name]));
  const visible  = findings.slice(0, MAX_ROWS);
  const overflow = findings.length - visible.length;
  return (
    <div style={CARD}>
      <div className="is-label" style={HEADER}>Security Findings</div>
      <AlarmLog entries={visible.map((f) => toEntry(f, time, names))} />
      {overflow > 0 && <div className="is-mono" style={OVERFLOW}>…+{overflow} more</div>}
    </div>
  );
}
