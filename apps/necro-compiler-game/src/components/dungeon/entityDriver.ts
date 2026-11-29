import {
  advanceTrack,
  reviveProgress,
  transitionProgress,
  type EntityVisualState,
  type PhaseTrack,
  type VisualProgress,
} from "../../entities/entityTransition.ts";
import type { VfxDirection } from "./castVfx.ts";
import type { MonsterBatch } from "./entityMeshes.ts";
/** Which Cast_VFX job, if any, owns an entity's look. */
export type VfxOwner = (entityId: string) => VfxDirection | null;
const NO_OWNER: VfxOwner = () => null;

export interface EntityDriver {
  /** Per-frame tick: advances shader time, then syncs state. */
  readonly tick: (time: number) => void;
  /** Applies the current entity states at clock time `now`. */
  readonly sync: (now: number) => void;
}

const ALIVE_POSE: VisualProgress = { dissolve: 0, purify: 0 };
const GONE_POSE: VisualProgress = { dissolve: 1, purify: 1 };
/**
 * Drives the per-instance aState attribute from the entityStates map.
 * Entities already in a non-ALIVE phase at creation start at their end pose. An entity owned by
 * a Cast_VFX job holds its pre-effect pose (the effect draws over it) and gets the end pose of its
 * state once the job hands it back.
 */
export function createEntityDriver(
  batches: readonly MonsterBatch[],
  readStates: () => ReadonlyMap<string, EntityVisualState>,
  reducedMotion: boolean,
  ownerOf: VfxOwner = NO_OWNER
): EntityDriver {
  const tracks = new Map<string, PhaseTrack>();
  /** Entities whose ALIVE phase follows an undo, and so fade back in. */
  const reviving = new Set<string>();
  const initial = readStates();
  for (const batch of batches) {
    for (const id of batch.ids) {
      tracks.set(id, { phase: initial.get(id) ?? "ALIVE", since: -Infinity });
    }
  }

  const sync = (now: number): void => {
    const states = readStates();
    for (const batch of batches) {
      const values = batch.stateAttr.array as Float32Array;
      let changed = false;
      batch.ids.forEach((id, i) => {
        const previous = tracks.get(id);
        const owner = ownerOf(id);
        let progress: VisualProgress;
        if (owner !== null) {
          tracks.set(id, { phase: states.get(id) ?? "ALIVE", since: -Infinity });
          reviving.delete(id);
          progress = owner === "CAST" ? ALIVE_POSE : GONE_POSE;
        } else {
          const track = advanceTrack(previous, states.get(id) ?? "ALIVE", now);
          tracks.set(id, track);
          if (track !== previous) {
            if (previous !== undefined && previous.phase !== "ALIVE" && track.phase === "ALIVE") reviving.add(id);
            else reviving.delete(id);
          }
          const elapsed = now - track.since;
          progress = reviving.has(id)
            ? reviveProgress(elapsed, reducedMotion)
            : transitionProgress(track.phase, elapsed, reducedMotion);
        }
        const dissolve = Math.fround(progress.dissolve);
        const purify = Math.fround(progress.purify);
        if (values[i * 2] !== dissolve || values[i * 2 + 1] !== purify) {
          values[i * 2] = dissolve;
          values[i * 2 + 1] = purify;
          changed = true;
        }
      });
      if (changed) batch.stateAttr.needsUpdate = true;
    }
  };

  return {
    sync,
    tick: (time) => {
      for (const batch of batches) batch.material.uniforms.uTime.value = time;
      sync(time);
    },
  };
}

// --- Selection dimming ---
/** Dimmed intensity multiplier for every monster other than the selected one. */
export const DIM_FACTOR = 0.35;
/** Full per-instance intensities, captured the first time a batch is dimmed. */
const baseIntensities = new WeakMap<object, Float32Array>();

/**
 * Scales the aIntensity of every instance except `selectedId` by `factor`.
 * A null `selectedId` restores every instance to its full value.
 */
export function dimOthers(
  batches: readonly MonsterBatch[],
  selectedId: string | null,
  factor: number = DIM_FACTOR
): void {
  for (const batch of batches) {
    const attr = batch.mesh.geometry.getAttribute("aIntensity");
    if (attr === undefined) continue;
    const values = attr.array as Float32Array;
    let base = baseIntensities.get(attr);
    if (base === undefined) {
      base = Float32Array.from(values);
      baseIntensities.set(attr, base);
    }
    batch.ids.forEach((id, i) => {
      values[i] = selectedId === null || id === selectedId ? base[i] : Math.fround(base[i] * factor);
    });
    attr.needsUpdate = true;
  }
}
