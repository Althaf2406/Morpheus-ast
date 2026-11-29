import type { FaultType } from "../../adapter";
import { FaultSelector } from "../../design/components/FaultSelector";

export const FAULT_TYPES: readonly FaultType[] = [
  "LATENCY",
  "NETWORK_FAILURE",
  "EXTREME_PAYLOAD",
  "UNCAUGHT_EXCEPTION",
];

const SHORT_LABELS: Readonly<Record<FaultType, string>> = {
  LATENCY: "LATENCY",
  NETWORK_FAILURE: "NETWORK",
  EXTREME_PAYLOAD: "PAYLOAD",
  UNCAUGHT_EXCEPTION: "EXCEPTION",
};

interface Props {
  readonly value: FaultType;
  readonly onChange: (next: FaultType) => void;
}

// --- Styles ---
const FIELD: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 4 };
const LABEL: React.CSSProperties = {
  fontSize:      12,
  color:         "var(--is-muted)",
  textTransform: "uppercase",
  letterSpacing: "0.08em",
};

export function FaultTypeSelect({ value, onChange }: Props) {
  return (
    <div style={FIELD}>
      <span className="is-label" style={LABEL} aria-hidden="true">Fault type</span>
      <FaultSelector options={FAULT_TYPES} value={value} onChange={onChange} labels={SHORT_LABELS} ariaLabel="Fault type" />
    </div>
  );
}
