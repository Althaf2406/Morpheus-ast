import type { CSSProperties, JSX } from "react";
import { severityTagBorderColor, type AlarmFields } from "./alarmLogFormat.ts";
// --- Types ---
export interface AlarmEntry extends AlarmFields {
  readonly id: string;
  /** Optional free text (title, category) printed after the file location. */
  readonly detail?: string;
}
export interface AlarmLogProps {
  readonly entries: readonly AlarmEntry[];
}
// --- Styles (tokens only) ---
const LINE: CSSProperties = {
  display:      "flex",
  alignItems:   "baseline",
  gap:          8,
  marginBottom: 4,
  fontSize:     12,
  color:        "var(--is-label)",
  whiteSpace:   "nowrap",
  overflow:     "hidden",
};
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
        <div key={e.id} style={LINE}>
          <span style={MUTED}>{e.time}</span>
          <span style={{ ...TAG, border: `1px solid var(--is-${severityTagBorderColor(e.severity)})` }}>
            {e.severity}
          </span>
          <span style={{ flexShrink: 0 }}>{e.functionName}</span>
          <span style={MUTED}>{e.fileLocation}</span>
          {e.detail !== undefined && (
            <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{e.detail}</span>
          )}
        </div>
      ))}
    </div>
  );
}
