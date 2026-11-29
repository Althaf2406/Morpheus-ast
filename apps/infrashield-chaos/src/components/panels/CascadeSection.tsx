import { useState } from "react";
import type { CSSProperties } from "react";
import type { CityNode, SREDashboardData } from "../../adapter.ts";
import { CascadeList } from "./CascadeList.tsx";
import { FONT_MONO } from "../../design/fonts.ts";
import "../../design/controls.css";
// --- Types ---
type Fault = NonNullable<SREDashboardData["lastFault"]>;
interface Props {
  readonly fault: Fault;
  readonly nodes: readonly CityNode[];
}
// --- Styles ---
const TOGGLE: CSSProperties = {
  boxSizing: "border-box", width: "100%", minHeight: 44, padding: "0 8px", textAlign: "left", background: "none",
  border: "1px solid var(--is-rail)", borderRadius: 0, color: "var(--is-caution)", fontFamily: FONT_MONO,
  fontSize: 12, cursor: "pointer",
};
const BODY: CSSProperties = { fontSize: 12, color: "var(--is-muted)" };
// --- Component ---
/** Cascade path, collapsed by default so the Patch bay stays on screen. */
export function CascadeSection({ fault, nodes }: Props) {
  const [open, setOpen] = useState(false);
  const nodesById = new Map(nodes.map((n) => [n.id, n]));
  return (
    <div>
      <button type="button" className="is-control" style={TOGGLE} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "▾" : "▸"} Cascade ({fault.cascadePath.length})
      </button>
      {open && (
        <div style={BODY}>
          <CascadeList cascadePath={fault.cascadePath} nodesById={nodesById} />
        </div>
      )}
    </div>
  );
}
