import type { CSSProperties, JSX } from "react";
import { severityTagBorderColor, type AlarmFields } from "./alarmLogFormat.ts";
// --- Types ---
export interface AlarmEntry extends AlarmFields {
  readonly id: string;
  /** Optional free text (the reason) printed on a second line under the record. */
  readonly detail?: string;
  /** Optional full file path, shown as a tooltip on the file location. */
  readonly fullLocation?: string;
}
export interface AlarmLogProps {
  readonly entries: readonly AlarmEntry[];
}
// --- Styles (tokens only) ---
const ENTRY: CSSProperties = { marginBottom: 6, minWidth: 0 };
const LINE: CSSProperties = {
  display:      "flex",
  alignItems:   "baseline",
  gap:          8,
  fontSize:     12,
  color:        "var(--is-label)",
  whiteSpace:   "nowrap",
  overflow:     "hidden",
};
const ELLIPSIS: CSSProperties = { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" };
const DETAIL: CSSProperties = { ...ELLIPSIS, whiteSpace: "nowrap", fontSize: 11, color: "var(--is-muted)" };
const TAG: CSSProperties = {
  flexShrink: 0,
  padding:    "0 4px",
  fontSize:   11,
  color:      "var(--is-label)",
  background: "var(--is-board)",
  borderRadius: 0,
};
const MUTED: CSSProperties = { color: "var(--is-muted)", flexShrink: 0 };
const EMPTY: CSSProperties = { fontSize: 12, color: "var(--is-safe)" };
// --- Component ---
export function AlarmLog({ entries }: AlarmLogProps): JSX.Element {
  if (entries.length === 0) {
    return <div className="is-mono" style={EMPTY}>NO ACTIVE FINDINGS</div>;
  }
  return (
    <div className="is-mono" role="log" aria-label="Alarm log">
      {entries.map((e) => (
        <div key={e.id} style={ENTRY}>
          <div style={LINE}>
            <span style={MUTED}>{e.time}</span>
            <span style={{ ...TAG, border: `1px solid var(--is-${severityTagBorderColor(e.severity)})` }}>
              {e.severity}
            </span>
            <span style={{ ...ELLIPSIS, flexShrink: 0, maxWidth: "45%" }} title={e.functionName}>{e.functionName}</span>
            <span style={{ ...MUTED, ...ELLIPSIS, flexShrink: 1 }} title={e.fullLocation ?? e.fileLocation}>
              {e.fileLocation}
            </span>
          </div>
          {e.detail !== undefined && <div style={DETAIL} title={e.detail}>{e.detail}</div>}
        </div>
      ))}
    </div>
  );
}
