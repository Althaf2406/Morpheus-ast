import { useEffect, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import type { DungeonRoom } from "../../adapter.ts";
import { createCastVfxLayer, type CastVfxSink } from "./castVfxLayer.ts";
import { createCastVfxPlayer, type VfxJob } from "./castVfxPlayer.ts";
import type { DungeonRig } from "./dungeonRig.ts";
import type { MonsterBatch } from "./entityMeshes.ts";
import { locateInstance } from "./monsterPicker.ts";
import type { RoomColors } from "./roomColors.ts";

interface Props {
  readonly rig:            DungeonRig;
  readonly batches:        readonly MonsterBatch[];
  readonly rooms:          readonly DungeonRoom[];
  /** Room origins; a room's floor sits at its origin height. */
  readonly positions:      ReadonlyMap<string, THREE.Vector3>;
  /** Every cast and undo requested so far; each plays once, to the end, however fast the spell resolved. */
  readonly vfxJobs:        readonly VfxJob[];
  readonly colorsRef:      MutableRefObject<RoomColors | null>;
  readonly reducedMotion:  boolean;
  readonly onTallyFlash:   (active: boolean) => void;
  readonly onTickUpdate:   (tick: ((t: number) => void) | null) => void;
}

/** Mounts the Cast_VFX layer and plays its jobs on the shared clock. The effect owns its monster until it ends. Renders nothing. */
export function CastVfxBridge({
  rig, batches, rooms, positions, vfxJobs, colorsRef, reducedMotion, onTallyFlash, onTickUpdate,
}: Props) {
  const playerRef = useRef(createCastVfxPlayer());
  playerRef.current.sync(vfxJobs);
  const flashRef = useRef(onTallyFlash);
  flashRef.current = onTallyFlash;
  useEffect(() => {
    const roomOf = (id: string): string | null =>
      rooms.find((r) => r.entities.some((e) => e.entityId === id))?.id ?? null;
    const scaled = new Map<string, [MonsterBatch, number, THREE.Matrix4]>();
    const scratch = new THREE.Matrix4();
    const swell = new THREE.Matrix4();
    const sink: CastVfxSink = {
      setDissolve(entityId, value) {
        if (entityId === null) return; // released: the entity driver rewrites its own value next frame
        for (const batch of batches) {
          const i = batch.ids.indexOf(entityId);
          if (i < 0) continue;
          // The effect owns the monster while it plays: dissolve from the timeline, no purify gleam.
          const values = batch.stateAttr.array as Float32Array;
          values[i * 2] = Math.fround(value);
          values[i * 2 + 1] = 0;
          batch.stateAttr.needsUpdate = true;
        }
      },
      setScale(entityId, factor) {
        if (entityId === null) {
          for (const [batch, i, base] of scaled.values()) {
            batch.mesh.setMatrixAt(i, base);
            batch.mesh.instanceMatrix.needsUpdate = true;
          }
          scaled.clear();
          return;
        }
        let entry = scaled.get(entityId);
        if (entry === undefined) {
          const batch = batches.find((b) => b.ids.includes(entityId));
          if (batch === undefined) return;
          const i = batch.ids.indexOf(entityId);
          const base = new THREE.Matrix4();
          batch.mesh.getMatrixAt(i, base);
          entry = [batch, i, base];
          scaled.set(entityId, entry);
        }
        const [batch, i, base] = entry;
        batch.mesh.setMatrixAt(i, scratch.copy(base).multiply(swell.makeScale(factor, factor, factor)));
        batch.mesh.instanceMatrix.needsUpdate = true;
      },
      setRoomTintFade(entityId, value) {
        const room = entityId === null ? null : roomOf(entityId);
        // The fade always runs from the old tint to the new one: reversed for an undo.
        const weight = playerRef.current.current()?.kind === "UNDO" ? 1 - value : value;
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
    const player = playerRef.current;
    player.rebind(layer);
    onTickUpdate((t) => player.tick(t, layer, (id) => locateInstance(batches, id) !== null));
    return () => {
      onTickUpdate(null);
      layer.dispose();
    };
  }, [rig, batches, rooms, positions, reducedMotion, colorsRef, onTickUpdate]);
  return null;
}
