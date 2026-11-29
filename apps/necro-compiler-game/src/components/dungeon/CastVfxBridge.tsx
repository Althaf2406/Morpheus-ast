import { useEffect, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import type { DungeonRoom } from "../../adapter.ts";
import { createCastVfxLayer, type CastVfxSink } from "./castVfxLayer.ts";
import type { CastVfxPlayer } from "./castVfxPlayer.ts";
import type { DungeonRig } from "./dungeonRig.ts";
import type { MonsterBatch } from "./entityMeshes.ts";
import { createMonsterVfxSink } from "./monsterVfxSink.ts";
import { locateInstance } from "./monsterPicker.ts";
import type { RoomColors } from "./roomColors.ts";

interface Props {
  readonly rig:            DungeonRig;
  readonly batches:        readonly MonsterBatch[];
  readonly rooms:          readonly DungeonRoom[];
  /** Room origins; a room's floor sits at its origin height. */
  readonly positions:      ReadonlyMap<string, THREE.Vector3>;
  /** Plays every requested cast and undo once, to the end, however fast the spell resolved. */
  readonly player:         CastVfxPlayer;
  readonly colorsRef:      MutableRefObject<RoomColors | null>;
  readonly reducedMotion:  boolean;
  readonly onTallyFlash:   (active: boolean) => void;
  readonly onTickUpdate:   (tick: ((t: number) => void) | null) => void;
}

/** Mounts the Cast_VFX layer and plays its jobs on the shared clock. The effect owns its monster until it ends. Renders nothing. */
export function CastVfxBridge({
  rig, batches, rooms, positions, player, colorsRef, reducedMotion, onTallyFlash, onTickUpdate,
}: Props) {
  const flashRef = useRef(onTallyFlash);
  flashRef.current = onTallyFlash;
  useEffect(() => {
    const roomOf = (id: string): string | null =>
      rooms.find((r) => r.entities.some((e) => e.entityId === id))?.id ?? null;
    const monsters = createMonsterVfxSink(batches);
    const sink: CastVfxSink = {
      ...monsters,
      setRoomTintFade(entityId, value) {
        const room = entityId === null ? null : roomOf(entityId);
        // The fade always runs from the old tint to the new one: reversed for an undo.
        const weight = player.current()?.kind === "UNDO" ? 1 - value : value;
        colorsRef.current?.setFade(room, weight);
      },
      setTallyFlash: (active) => flashRef.current(active),
    };
    const layer = createCastVfxLayer({
      scene: rig.scene, reducedMotion, locate: (id) => locateInstance(batches, id), sink,
      camera: rig.camera,
      floorY: (id) => { const room = roomOf(id); return room === null ? null : positions.get(room)?.y ?? null; },
      shake: (dx, dy) => { rig.dom.style.transform = dx === 0 && dy === 0 ? "" : `translate(${dx}px, ${dy}px)`; },
    });
    // A rebuild (the layout refreshes right after an undo) continues the effect where it was.
    // No ticks run under Reduced_Motion: the player stays detached and every job is skipped.
    if (!reducedMotion) player.attach(layer);
    onTickUpdate((t) => player.tick(t, layer, (id) => locateInstance(batches, id) !== null));
    return () => {
      onTickUpdate(null);
      player.detach();
      layer.dispose();
    };
  }, [rig, batches, rooms, positions, player, reducedMotion, colorsRef, onTickUpdate]);
  return null;
}
