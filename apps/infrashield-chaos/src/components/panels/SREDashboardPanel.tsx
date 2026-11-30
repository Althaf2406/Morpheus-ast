import { useMemo } from "react";
import type { CSSProperties } from "react";
import type { CyberCityLayout, InfraShieldAdapter, SREDashboardData } from "../../adapter.ts";
import { Panel, formatIdTag } from "../../design/components/Panel.tsx";
import "../../design/controls.css";
import { BlastRadiusCard }       from "./BlastRadiusCard.tsx";
import { TopologyMetricsCard }   from "./TopologyMetricsCard.tsx";
import { SecurityFindingsCard }  from "./SecurityFindingsCard.tsx";
import { AIPatchCard }           from "./AIPatchCard.tsx";
import { BugfixSpecButton }      from "./BugfixSpecButton.tsx";
import { BugfixDownloadButton }  from "./BugfixDownloadButton.tsx";
import { PatchController }       from "./PatchController.tsx";
import { RackAnnunciator }       from "./RackAnnunciator.tsx";
import { CascadeSection }        from "./CascadeSection.tsx";
// --- Types ---
export type DashboardAdapter = Pick<
  InfraShieldAdapter,
  "getSREDashboard" | "generateBugfixSpec" | "generateBugfixFile"
>;
interface Props {
  readonly adapter:        DashboardAdapter;
  readonly layout:         CyberCityLayout;
  readonly patch:          SREDashboardData["lastPatch"];
  readonly isPatchApplied: boolean;
  readonly onApplyPatch:   () => void;
  readonly onRollback:     () => void;
  /** Inside the Bottom_Sheet: flow in the sheet instead of docking to the right edge. */
  readonly embedded?:      boolean;
}
// --- Styles (tokens only) ---
const RACK: CSSProperties = {
  position:      "fixed",
  top:           0,
  right:         0,
  bottom:        0,
  width:         360,
  overflowY:     "auto",
  display:       "flex",
  flexDirection: "column",
  gap:           6,
  padding:       8,
  background:    "var(--is-night)",
  borderLeft:    "1px solid var(--is-rail)",
  zIndex:        10,
};
const EMBEDDED: CSSProperties = { display: "flex", flexDirection: "column", gap: 8 };
const RULE: CSSProperties = { height: 1, background: "var(--is-rail)", flexShrink: 0 };
// --- Component ---
/** Instrument Rack: always rendered. Gauge, patch bay, annunciator with cascade and counters, then the alarm log. */
export function SREDashboardPanel({
  adapter, layout, patch, isPatchApplied, onApplyPatch, onRollback, embedded = false,
}: Props) {
  // --- Engine snapshot (recomputed when the layout or patch changes) ---
  const dashboard = useMemo(() => adapter.getSREDashboard(), [adapter, layout, patch]);
  const fault = layout.activeFault ?? dashboard.lastFault;
  const isFaultInjected = fault !== null;
  return (
    <div
      data-tour="sre-panel"
      style={embedded ? EMBEDDED : RACK}
      {...(embedded ? {} : { className: "rack-scroll", role: "region", "aria-label": "Instrument rack", tabIndex: 0 })}
    >
      <Panel dense idTag={formatIdTag(3, "instrument rack")}>
        <BlastRadiusCard blastRadiusScore={fault?.blastRadiusScore ?? 0} lastFault={fault} nodes={layout.nodes} />
      </Panel>
      <Panel dense idTag={formatIdTag(5, "patch bay")}>
        <PatchController
          hasPatch={patch !== null}
          isPatchApplied={isPatchApplied}
          onApplyPatch={onApplyPatch}
          onRollback={onRollback}
        />
        <BugfixSpecButton adapter={adapter} isEnabled={isFaultInjected} />
        <BugfixDownloadButton adapter={adapter} isEnabled={isFaultInjected} />
        <AIPatchCard lastPatch={patch} />
      </Panel>
      <Panel dense idTag={formatIdTag(7, "annunciator")}>
        <RackAnnunciator fault={fault} nodes={layout.nodes} />
        {fault !== null && <CascadeSection fault={fault} nodes={layout.nodes} />}
        <div style={RULE} />
        <TopologyMetricsCard
          totalFunctions={dashboard.totalFunctions}
          totalEdges={dashboard.totalEdges}
          totalCircularDeps={dashboard.totalCircularDeps}
          avgComplexity={dashboard.avgComplexity}
          maxComplexity={dashboard.maxComplexity}
        />
      </Panel>
      <Panel dense idTag={formatIdTag(4, "alarm log")}>
        <SecurityFindingsCard findings={layout.securityFindings} nodes={layout.nodes} />
      </Panel>
    </div>
  );
}
