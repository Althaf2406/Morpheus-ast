import { useEffect, useRef, type MutableRefObject } from "react";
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
  /** `SpellState.pending`: read only. */
  readonly pending:        PendingSpell | null;
  readonly colorsRef:      MutableRefObject<RoomColors | null>;
  readonly reducedMotion:  boolean;
  readonly onTallyFlash:   (active: boolean) => void;
  readonly onTickUpdate:   (tick: ((t: number) => void) | null) => void;
}
const MS_PER_SECOND = 1000;

/** Mounts the Cast_VFX layer and feeds it from `pending`. A finished spell keeps playing for its 900 ms. Renders nothing. */
export function CastVfxBridge({
  rig, batches, rooms, pending, colorsRef, reducedMotion, onTallyFlash, onTickUpdate,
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
    const sink: CastVfxSink = {
      setDissolve(entityId, value) {
        if (entityId === null) return;
        for (const batch of batches) {
          const i = batch.ids.indexOf(entityId);
          if (i < 0) continue;
          // Raise only: the entity driver owns the state-driven value.
          const values = batch.stateAttr.array as Float32Array;
          values[i * 2] = Math.max(values[i * 2], Math.fround(value));
          batch.stateAttr.needsUpdate = true;
        }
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
    });
    if (shownRef.current !== null) layer.setPending(shownRef.current);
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
  }, [rig, batches, rooms, reducedMotion, colorsRef, onTickUpdate]);
  return null;
}
