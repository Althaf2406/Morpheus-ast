import type { CSSProperties } from "react";
import type { CyberCityLayout } from "../../adapter.ts";
import { AlarmLog, type AlarmEntry } from "../../design/components/AlarmLog.tsx";
import { findingLabel } from "./findingLabels.ts";
// --- Finding shape (real engine result) ---
export type Finding = CyberCityLayout["securityFindings"][number];
// --- Types ---
interface Props {
  readonly findings: readonly Finding[];
}
const MAX_ROWS = 5;
/** Findings carry no timestamp, so the time column prints a fixed blank clock. */
const NO_TIME = "--:--:--";
// --- Helpers ---
function functionName(functionId: string | null): string {
  if (functionId === null) return "-";
  const sep = functionId.lastIndexOf("::");
  return sep === -1 ? functionId : functionId.slice(sep + 2);
}
function toEntry(f: Finding): AlarmEntry {
  const label = findingLabel(f.category);
  return {
    id:           f.findingId,
    time:         NO_TIME,
    severity:     f.severity,
    functionName: functionName(f.functionId),
    fileLocation: `${f.filePath}:${f.range.startLine}`,
    detail:       label === null ? f.title : `${label} ${f.title}`,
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
export function SecurityFindingsCard({ findings }: Props) {
  const visible  = findings.slice(0, MAX_ROWS);
  const overflow = findings.length - visible.length;
  return (
    <div style={CARD}>
      <div className="is-label" style={HEADER}>Security Findings</div>
      <AlarmLog entries={visible.map(toEntry)} />
      {overflow > 0 && <div className="is-mono" style={OVERFLOW}>…+{overflow} more</div>}
    </div>
  );
}
