import type { CSSProperties } from "react";
import type { SREDashboardData } from "../../adapter.ts";
// --- Types ---
type Props = Pick<
  SREDashboardData,
  "totalFunctions" | "totalEdges" | "totalCircularDeps" | "avgComplexity" | "maxComplexity"
>;
interface CounterProps {
  readonly label: string;
  readonly value: string | number;
  readonly color?: string;
}
// --- Styles (tokens only) ---
const CARD: CSSProperties = { padding: "4px 0" };
const HEADER: CSSProperties = {
  fontSize:      12,
  color:         "var(--is-muted)",
  letterSpacing: "0.08em",
  marginBottom:  4,
};
const GRID: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 12, rowGap: 2 };
const ROW: CSSProperties = {
  display:        "flex",
  justifyContent: "space-between",
  alignItems:     "center",
  fontSize:       12,
};
// --- Counter: small labeled value ---
function Counter({ label, value, color = "var(--is-label)" }: CounterProps) {
  return (
    <div className="is-mono" style={ROW}>
      <span style={{ color: "var(--is-muted)" }}>{label}</span>
      <span style={{ color, fontWeight: 600 }}>{value}</span>
    </div>
  );
}
// --- Component ---
export function TopologyMetricsCard({
  totalFunctions,
  totalEdges,
  totalCircularDeps,
  avgComplexity,
  maxComplexity,
}: Props) {
  const circColor = totalCircularDeps > 0 ? "var(--is-caution)" : "var(--is-safe)";
  return (
    <div style={CARD}>
      <div className="is-label" style={HEADER}>Topology</div>
      <div style={GRID}>
        <Counter label="Functions" value={totalFunctions} />
        <Counter label="Edges" value={totalEdges} />
        <Counter label="Circular Deps" value={totalCircularDeps} color={circColor} />
        <Counter label="Avg Complexity" value={avgComplexity.toFixed(1)} />
        <Counter label="Max Complexity" value={maxComplexity} />
      </div>
    </div>
  );
}
