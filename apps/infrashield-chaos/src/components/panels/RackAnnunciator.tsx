import { useMemo, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import type { CityNode, SREDashboardData } from "../../adapter.ts";
import { Annunciator, litIdsFromCount, orderLamps, type LampSpec } from "../../design/components/Annunciator.tsx";
import { shortLampLabels } from "./displayNames.ts";
import { revealOrder } from "../city/revealOrder.ts";
import { getSceneSync, litLampIds, subscribeSceneSync } from "../city/sceneSync.ts";
// --- Types ---
interface Props {
  readonly fault: SREDashboardData["lastFault"];
  readonly nodes: readonly CityNode[];
}
const HEADER: CSSProperties = { fontSize: 12, color: "var(--is-muted)", letterSpacing: "0.08em", marginBottom: 4 };
const IDLE: CSSProperties = { fontSize: 12, color: "var(--is-muted)" };
/** Three columns, four rows; the rest collapse into a "+N more" line. */
const MAX_LAMPS = 12;
// --- Component ---
/**
 * Annunciator fed by the scene's PhaseState (same snapshot, same Reveal_Order), so lamps light and go out
 * in step with the buildings. Without a running scene (fallback view) every lamp of the fault is lit.
 */
export function RackAnnunciator({ fault, nodes }: Props) {
  const sync = useSyncExternalStore(subscribeSceneSync, getSceneSync, getSceneSync);
  const lamps = useMemo(() => {
    const names = new Map(nodes.map((n) => [n.id, n.name]));
    const labelOf = (id: string): string => names.get(id) ?? id;
    const withShortLabels = (list: readonly LampSpec[]): readonly LampSpec[] => {
      const shorts = shortLampLabels(list.slice(0, MAX_LAMPS).map((l) => l.label));
      return list.map((l, i) => (i < shorts.length ? { ...l, short: shorts[i] } : l));
    };
    if (fault !== null) return withShortLabels(orderLamps(fault.targetFunctionId, revealOrder(fault), labelOf));
    // After a patch the fault is gone; the scene still animates the lamps going out.
    return sync === null ? [] : withShortLabels(orderLamps(sync.targetId, sync.order, labelOf));
  }, [fault, nodes, sync?.targetId, sync?.order]);
  const litIds = useMemo(
    () => (sync === null ? litIdsFromCount(lamps, lamps.length) : litLampIds(sync)),
    [lamps, sync],
  );
  return (
    <div style={{ padding: "4px 0" }}>
      <div className="is-label" style={HEADER}>Annunciator</div>
      {lamps.length === 0 && <div className="is-mono" style={IDLE}>NO LAMPS LIT</div>}
      <Annunciator lamps={lamps} litIds={litIds} maxLamps={MAX_LAMPS} />
    </div>
  );
}
