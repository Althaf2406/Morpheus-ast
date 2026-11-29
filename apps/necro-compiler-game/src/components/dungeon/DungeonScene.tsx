import { useCallback, useEffect, useRef, useState } from "react";
import { createCastVfxPlayer, type VfxJob } from "./castVfxPlayer.ts";
import { CastVfxBridge } from "./CastVfxBridge.tsx";
import type { RoomColors } from "./roomColors.ts";
import type { DungeonLayout } from "../../adapter.ts";
import type { EntityVisualState } from "../../entities/entityTransition.ts";
import { AtmosphereLayer } from "./AtmosphereLayer.tsx";
import { DungeonCorridors } from "./DungeonCorridors.tsx";
import { DungeonInteraction } from "./DungeonInteraction.tsx";
import { DungeonRooms } from "./DungeonRooms.tsx";
import { createDungeonRig, type DungeonRig } from "./dungeonRig.ts";
import { EntityLayer } from "./EntityLayer.tsx";
import type { MonsterBatch } from "./entityMeshes.ts";
import type { PickHit } from "./monsterPicker.ts";
import { roomReach } from "./roomFocus.ts";
import { useStableRoomPositions } from "../../layout/useStableRoomPositions.ts";
import { useTickRegistry } from "./useTickRegistry.ts";
interface Props {
  readonly layout: DungeonLayout;
  readonly entityStates?: ReadonlyMap<string, EntityVisualState>;
  readonly selectedEntityId: string | null;
  readonly onSelectEntity: (entityId: string | null) => void;
  readonly onHoverEntity: (hit: PickHit | null) => void;
  /** Called once the renderer exists and the first frame can draw. */
  readonly onReady?: () => void;
  readonly vfxJobs: readonly VfxJob[];
  readonly onTallyFlash?: (active: boolean) => void;
}
const NO_FLASH = (): void => undefined;
const NO_ENTITY_STATES: ReadonlyMap<string, EntityVisualState> = new Map();
const NO_BATCHES: readonly MonsterBatch[] = [];
export function DungeonScene({
  layout, entityStates = NO_ENTITY_STATES, selectedEntityId, onSelectEntity, onHoverEntity, onReady,
  vfxJobs, onTallyFlash = NO_FLASH,
}: Props) {
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [rig, setRig]         = useState<DungeonRig | null>(null);
  const [batches, setBatches] = useState<readonly MonsterBatch[]>(NO_BATCHES);
  const positions             = useStableRoomPositions(layout.rooms, layout.corridors);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const handleHover = useCallback((hit: PickHit | null) => {
    setHoveredId(hit === null ? null : hit.entityId);
    onHoverEntity(hit);
  }, [onHoverEntity]);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // One player per scene: its jobs and ownership outlive every rebuild of the monster batches.
  const [player] = useState(createCastVfxPlayer);
  player.sync(vfxJobs);
  // No ticks run under Reduced_Motion, so no effect owns a monster there.
  const vfxOwner = useCallback((id: string) => (reducedMotion ? null : player.ownerOf(id)), [player, reducedMotion]);
  const {
    handleRoomTick, handleEntityTick, handleOverlayTick, handleAtmosphereTick, handleVfxTick, runTicks,
  } = useTickRegistry();
  const colorsRef = useRef<RoomColors | null>(null);
  const handleColors = useCallback((colors: RoomColors | null) => { colorsRef.current = colors; }, []);
  // --- Renderer + scene setup (runs once) ---
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (canvas == null || container == null) return;
    const created = createDungeonRig({
      canvas,
      container,
      positions,
      reach: roomReach(layout.rooms),
      onFrame: (elapsed) => {
        if (!reducedMotion) runTicks(elapsed);
      },
    });
    setRig(created);
    return () => {
      created.dispose();
      setRig(null);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (rig != null) onReady?.(); }, [rig, onReady]);
  return (
    <div ref={containerRef} data-tour="monster-target" style={{ width: "100%", height: "100%", position: "relative" }}>
      <canvas
        ref={canvasRef}
        aria-label="Dungeon view. Click a monster to select it."
        style={{ display: "block", width: "100%", height: "100%" }}
      />
      {rig != null && (
        <>
          <DungeonRooms
            rooms={layout.rooms}
            positions={positions}
            scene={rig.scene}
            entityStates={entityStates}
            selectedEntityId={selectedEntityId}
            onColors={handleColors}
            onTickUpdate={handleRoomTick}
          />
          <AtmosphereLayer
            layout={layout}
            positions={positions}
            scene={rig.scene}
            reducedMotion={reducedMotion}
            onTickUpdate={handleAtmosphereTick}
          />
          <DungeonCorridors
            corridors={layout.corridors}
            rooms={layout.rooms}
            positions={positions}
            scene={rig.scene}
          />
          <EntityLayer
            rooms={layout.rooms}
            positions={positions}
            scene={rig.scene}
            rig={rig}
            entityStates={entityStates}
            hoveredEntityId={hoveredId}
            selectedEntityId={selectedEntityId}
            reducedMotion={reducedMotion}
            vfxOwner={vfxOwner}
            onBatches={setBatches}
            onTickUpdate={handleEntityTick}
          />
          <DungeonInteraction
            rig={rig}
            batches={batches}
            rooms={layout.rooms}
            positions={positions}
            entityStates={entityStates}
            selectedEntityId={selectedEntityId}
            reducedMotion={reducedMotion}
            onHover={handleHover}
            onSelect={onSelectEntity}
            onTickUpdate={handleOverlayTick}
          />
          <CastVfxBridge
            rig={rig}
            batches={batches}
            rooms={layout.rooms}
            positions={positions}
            player={player}
            colorsRef={colorsRef}
            reducedMotion={reducedMotion}
            onTallyFlash={onTallyFlash}
            onTickUpdate={handleVfxTick}
          />
        </>
      )}
    </div>
  );
}
