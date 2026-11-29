import { useEffect, useMemo, useState } from "react";
import type { CyberCityLayout } from "../../adapter.ts";
import { useCityPositions } from "../../hooks/useCityPositions.ts";
import { useCityRenderer } from "../../hooks/useCityRenderer.ts";
import { frameCamera } from "../../layout/frameCamera.ts";
import { CityNodes } from "./CityNodes.tsx";
import { CityEdges } from "./CityEdges.tsx";
import { FaultOverlay } from "./FaultOverlay.tsx";
import { BuildingHighlights } from "./BuildingHighlights.tsx";
import { BuildingTooltip } from "./BuildingTooltip.tsx";
import { SelectedTag } from "./SelectedTag.tsx";
import { useScenePhase } from "./scenePhase.ts";
import { useIdleDrift } from "./useIdleDrift.ts";
import { useBuildingPicking } from "./useBuildingPicking.ts";
import type { PickHit } from "./useBuildingPicking.ts";

interface Props {
  readonly layout: CyberCityLayout;
  readonly selectedId?: string | null;
  /** True while a patch is applied; with the layout's fault it selects the Animation_Phase. */
  readonly isPatchApplied?: boolean;
  readonly onHover?: (id: string | null) => void;
  readonly onSelect?: (id: string) => void;
  /** Called once, when the renderer exists and the first frame can draw. */
  readonly onReady?: () => void;
}

export function CyberCityScene({ layout, selectedId = null, isPatchApplied = false, onHover, onSelect, onReady }: Props) {
  const positions = useCityPositions(layout.nodes, layout.edges);
  // Positions are recomputed whenever a complexity changes, so they are the only dependency needed.
  const frame     = useMemo(
    () => frameCamera(positions, new Map(layout.nodes.map((n) => [n.id, n.complexity]))),
    [positions]
  );
  const { canvasRef, view, registerTick } = useCityRenderer(frame);

  useEffect(() => { if (view != null) onReady?.(); }, [view, onReady]);
  // --- Reduced motion (read once per mount) ---
  const [reducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const track = useScenePhase(layout.activeFault, isPatchApplied);
  // --- Hover and selection picking ---
  const [hit, setHit] = useState<PickHit | null>(null);
  const hovered = hit == null ? undefined : layout.nodes.find((n) => n.id === hit.id);
  useBuildingPicking({
    canvas: canvasRef.current,
    view,
    registerTick,
    onHover: (h) => { setHit(h); onHover?.(h?.id ?? null); },
    onSelect: (id) => onSelect?.(id),
  });
  useIdleDrift({ canvas: canvasRef.current, view, registerTick, reducedMotion });
  const selected = selectedId === null ? undefined : layout.nodes.find((n) => n.id === selectedId);
  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <canvas
        ref={canvasRef}
        style={{ display: "block", width: "100%", height: "100%" }}
      />
      {view != null && (
        <>
          <CityNodes nodes={layout.nodes} positions={positions} scene={view.scene} />
          <CityEdges
            edges={layout.edges}
            nodes={layout.nodes}
            positions={positions}
            scene={view.scene}
            reducedMotion={reducedMotion}
            registerTick={registerTick}
          />
          <FaultOverlay
            nodes={layout.nodes}
            edges={layout.edges}
            positions={positions}
            scene={view.scene}
            track={track}
            reducedMotion={reducedMotion}
            registerTick={registerTick}
          />
          <BuildingHighlights
            nodes={layout.nodes}
            positions={positions}
            scene={view.scene}
            hoveredId={hovered?.id ?? null}
            selectedId={selectedId}
          />
        </>
      )}
      {view != null && selected !== undefined && selected.id !== hovered?.id && (
        <SelectedTag
          node={selected}
          position={positions.get(selected.id)}
          view={view}
          canvas={canvasRef.current}
          registerTick={registerTick}
        />
      )}
      {hit != null && hovered != null && <BuildingTooltip node={hovered} x={hit.x} y={hit.y} />}
    </div>
  );
}
