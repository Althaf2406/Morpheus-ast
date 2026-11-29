import type * as THREE from "three";
import { createBeacon } from "./beacon.ts";
import { createGroundRing } from "./groundRing.ts";
import { createPatchSweep } from "./patchSweep.ts";
import type { AnimationPhase, PhaseState } from "./phaseReducer.ts";
import { createStrobe } from "./strobe.ts";
export interface EffectTarget {
  readonly x: number;
  readonly z: number;
  /** Rendered height of the target building. */
  readonly height: number;
}
export interface FaultEffects {
  readonly objects: readonly THREE.Object3D[];
  /** Feeds every effect from one PhaseState; elapsedMs is unclamped so the beacon keeps turning. */
  apply(phase: AnimationPhase, state: PhaseState, affectedCount: number, target: EffectTarget | null, elapsedMs: number): void;
  dispose(): void;
}
/** Beacon, ground ring, screen strobe and patch sweep. They hold no timing of their own. */
export function createFaultEffects(scene: THREE.Scene, reducedMotion: boolean, strobeParent?: HTMLElement): FaultEffects {
  const beacon = createBeacon(scene);
  const ring = createGroundRing(scene);
  const sweep = createPatchSweep(scene);
  const strobe = strobeParent === undefined ? null : createStrobe(strobeParent);
  return {
    objects: [beacon.mesh, ring.mesh, sweep.mesh],
    apply(phase, state, affectedCount, target, elapsedMs) {
      const roof = target === null ? null : { x: target.x, y: target.height, z: target.z };
      beacon.update(state.beaconOn, roof, elapsedMs, reducedMotion);
      ring.update(state.groundRingProgress, target);
      strobe?.update(state.strobeProgress);
      const sweeping = phase === "patch" || phase === "rollback";
      sweep.update(state, affectedCount, sweeping ? target : null);
    },
    dispose() {
      beacon.dispose();
      ring.dispose();
      sweep.dispose();
      strobe?.dispose();
    },
  };
}
