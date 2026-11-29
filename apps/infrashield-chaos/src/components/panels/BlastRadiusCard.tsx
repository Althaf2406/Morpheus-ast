import type { CSSProperties } from "react";
import type { CityNode, SREDashboardData } from "../../adapter.ts";
import { FunctionRef } from "./FunctionRef.tsx";
import { Gauge } from "../../design/components/Gauge.tsx";
// --- Types ---
interface Props {
  readonly blastRadiusScore: number;
  readonly lastFault: SREDashboardData["lastFault"];
  readonly nodes: readonly CityNode[];
}
// --- Helpers ---
export function scoreToPercent(score: number): number {
  return Math.min(100, Math.max(0, Math.round(score * 100)));
}
function needleColor(score: number): string {
  if (score > 0.7) return "var(--is-danger)";
  if (score >= 0.3) return "var(--is-caution)";
  return "var(--is-info)";
}
// --- Styles ---
const LABEL: CSSProperties = { fontSize: 12, color: "var(--is-muted)", letterSpacing: "0.08em", marginBottom: 4 };
const ROW: CSSProperties = { display: "flex", alignItems: "flex-start", gap: 8 };
const SIDE: CSSProperties = { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6, fontSize: 12 };
const KEY: CSSProperties = { display: "block", color: "var(--is-muted)", fontSize: 11 };
const VALUE: CSSProperties = { color: "var(--is-label)", overflowWrap: "anywhere" };
const IDLE: CSSProperties = { color: "var(--is-muted)", letterSpacing: "0.08em" };
// --- Component ---
/** Gauge at the left; target, affected count and fault type at the right. Always rendered. */
export function BlastRadiusCard({ blastRadiusScore, lastFault, nodes }: Props) {
  const nodesById = new Map(nodes.map((n) => [n.id, n]));
  const pct = lastFault === null ? 0 : scoreToPercent(blastRadiusScore);
  return (
    <div className="is-mono">
      <div className="is-label" style={LABEL}>Blast Radius</div>
      <div style={ROW}>
        <Gauge value={pct} needleColor={lastFault === null ? "var(--is-info)" : needleColor(blastRadiusScore)} />
        <div style={SIDE}>
          {lastFault === null ? (
            <span className="is-label" style={IDLE}>NO ACTIVE FAULT</span>
          ) : (
            <>
              <span><span style={KEY}>Target</span>
                <span style={VALUE}><FunctionRef functionId={lastFault.targetFunctionId} nodesById={nodesById} /></span>
              </span>
              <span><span style={KEY}>Affected</span>
                <span style={VALUE}>{lastFault.affectedNodes.length} nodes</span>
              </span>
              <span><span style={KEY}>Fault type</span>
                <span style={VALUE}>{lastFault.faultType}</span>
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
