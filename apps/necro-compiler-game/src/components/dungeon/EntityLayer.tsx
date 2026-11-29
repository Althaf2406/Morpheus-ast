import { useEffect, useRef } from "react";
import type * as THREE from "three";
import type { DungeonRoom } from "../../adapter.ts";
import { placeRoomEntities } from "../../entities/entityPlacement.ts";
import type { EntityVisualState } from "../../entities/entityTransition.ts";
import { ROOM_SCALE } from "./DungeonRooms.tsx";
import type { DungeonRig } from "./dungeonRig.ts";
import { createEntityDriver, type EntityDriver, type VfxOwner } from "./entityDriver.ts";
import { buildMonsterBatches, type MonsterBatch } from "./entityMeshes.ts";
import { createNameLabelLayer, type NameLabelLayer } from "./nameLabelLayer.ts";
import { createShadowDiscs, type ShadowSpot } from "./shadowDiscs.ts";

// --- Props ---

interface Props {
  readonly rooms:         readonly DungeonRoom[];
  readonly positions:     ReadonlyMap<string, THREE.Vector3>;
  readonly scene:         THREE.Scene;
  /** Camera, controls and the canvas whose parent hosts the Name_Label overlay. */
  readonly rig:           DungeonRig;
  readonly hoveredEntityId:  string | null;
  readonly selectedEntityId: string | null;
  /** Visual state per entityId; missing ids are ALIVE. TASK-NC-07 only updates this map. */
  readonly entityStates:  ReadonlyMap<string, EntityVisualState>;
  readonly reducedMotion: boolean;
  /** The Cast_VFX job owning a monster, if any; the driver then holds its pre-effect pose. */
  readonly vfxOwner:      VfxOwner;
  /** Receives the monster batches (for picking) once built, and an empty list on teardown. */
  readonly onBatches:     (batches: readonly MonsterBatch[]) => void;
  readonly onTickUpdate:  (tick: ((t: number) => void) | null) => void;
}

export function EntityLayer({
  rooms, positions, scene, rig, entityStates, hoveredEntityId, selectedEntityId,
  reducedMotion, vfxOwner, onBatches, onTickUpdate,
}: Props) {
  const statesRef = useRef(entityStates);
  statesRef.current = entityStates;
  const ownerRef = useRef(vfxOwner);
  ownerRef.current = vfxOwner;
  const driverRef = useRef<EntityDriver | null>(null);
  const labelsRef = useRef<NameLabelLayer | null>(null);
  const hoverRef = useRef(hoveredEntityId);
  hoverRef.current = hoveredEntityId;
  const selectedRef = useRef(selectedEntityId);
  selectedRef.current = selectedEntityId;

  // --- Build meshes when the dungeon changes ---
  useEffect(() => {
    const container = rig.dom.parentElement;
    if (container == null) return;
    const shadowSpots: ShadowSpot[] = [];
    const placed = rooms.flatMap((room) => {
      const origin = positions.get(room.id);
      if (origin == null) return [];
      const inRoom = placeRoomEntities(room.entities, origin, ROOM_SCALE[room.size], room.size === "BOSS");
      for (const p of inRoom) shadowSpots.push({ x: p.x, floorY: origin.y, z: p.z, radius: p.radius });
      return inRoom;
    });
    const labels = createNameLabelLayer({ scene, camera: rig.camera, container, placed });
    const redraw = () => labels.draw();
    rig.controls.addEventListener("change", redraw);
    labelsRef.current = labels;
    labels.update(hoverRef.current, selectedRef.current);
    const batches = buildMonsterBatches(placed, reducedMotion);
    const shadows = createShadowDiscs(shadowSpots);
    scene.add(shadows.mesh);
    const driver = createEntityDriver(batches, () => statesRef.current, reducedMotion, (id) => ownerRef.current(id));
    batches.forEach((batch) => scene.add(batch.mesh));
    driver.sync(0);
    driverRef.current = driver;
    onTickUpdate((t) => {
      driver.tick(t);
      labels.update(hoverRef.current, selectedRef.current);
    });
    onBatches(batches);
    return () => {
      onBatches([]);
      onTickUpdate(null);
      driverRef.current = null;
      labelsRef.current = null;
      rig.controls.removeEventListener("change", redraw);
      labels.dispose();
      scene.remove(shadows.mesh);
      shadows.dispose();
      batches.forEach((batch) => {
        scene.remove(batch.mesh);
        batch.dispose();
      });
    };
  }, [rooms, positions, scene, rig, reducedMotion, onBatches, onTickUpdate]);

  // --- Reduced motion has no ticks: apply state changes immediately ---
  useEffect(() => {
    if (reducedMotion) driverRef.current?.sync(0);
  }, [entityStates, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) labelsRef.current?.update(hoveredEntityId, selectedEntityId);
  }, [hoveredEntityId, selectedEntityId, reducedMotion]);

  return null;
}
