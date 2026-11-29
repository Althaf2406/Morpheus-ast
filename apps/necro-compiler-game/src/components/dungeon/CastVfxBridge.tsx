import { useEffect, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import type { DungeonRoom } from "../../adapter.ts";
import type { PendingSpell } from "../../spells/spellState.ts";
import { CAST_VFX_DURATION_MS } from "./castVfx.ts";
import { createCastVfxLayer, type CastVfxSink, type VfxPending } from "./castVfxLayer.ts";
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
  /** `SpellState.pending`: read only. */
  readonly pending:        PendingSpell | null;
  readonly colorsRef:      MutableRefObject<RoomColors | null>;
  readonly reducedMotion:  boolean;
  readonly onTallyFlash:   (active: boolean) => void;
  readonly onTickUpdate:   (tick: ((t: number) => void) | null) => void;
}
const MS_PER_SECOND = 1000;

/** Mounts the Cast_VFX layer and feeds it from `pending`. A finished spell keeps playing for its full duration. Renders nothing. */
export function CastVfxBridge({
  rig, batches, rooms, positions, pending, colorsRef, reducedMotion, onTallyFlash, onTickUpdate,
}: Props) {
  const wantRef = useRef(pending);
  wantRef.current = pending;
  const flashRef = useRef(onTallyFlash);
  flashRef.current = onTallyFlash;
  // Survive a rebuild of the layer (the layout refreshes right after an undo).
  const shownRef = useRef<VfxPending | null>(null);
  const startRef = useRef(0);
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
        const weight = shownRef.current?.kind === "UNDO" ? 1 - value : value;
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
    if (shownRef.current !== null) layer.setPending(shownRef.current, startRef.current);
    onTickUpdate((t) => {
      const want = wantRef.current;
      if (want !== null && want !== shownRef.current) {
        shownRef.current = want;
        startRef.current = t;
        layer.setPending(want);
      } else if (want === null && shownRef.current !== null
        && (t - startRef.current) * MS_PER_SECOND >= CAST_VFX_DURATION_MS) {
        shownRef.current = null;
        layer.setPending(null);
      }
      layer.tick(t);
    });
    return () => {
      onTickUpdate(null);
      layer.dispose();
    };
  }, [rig, batches, rooms, positions, reducedMotion, colorsRef, onTickUpdate]);
  return null;
}
