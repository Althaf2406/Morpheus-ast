import * as THREE from "three";
import { PALETTE } from "../../design/tokens.ts";
import type { PhaseState } from "./phaseReducer.ts";

// --- Constants ---
const SLAB_SIZE = 2.4;
const SLAB_THICKNESS = 0.08;
const SLAB_OPACITY = 0.55;

export interface SweepPosition {
  readonly x: number;
  readonly z: number;
  /** Rendered height of the target Building. */
  readonly height: number;
}

/**
 * Sweep progress 0..1 derived from a patch or rollback PhaseState only: the target
 * counts as one step, each affected Building that is no longer in litAffectedIds
 * (re-lit in warm sodium) as another. Rollback is the inverse because its
 * PhaseState is the time-reverse of patch.
 */
export function sweepProgress(state: PhaseState, affectedCount: number): number {
  const total = affectedCount + 1;
  const relit = Math.max(affectedCount - state.litAffectedIds.length, 0);
  const done = (state.targetLit ? 1 : 0) + relit;
  return Math.min(Math.max(done / total, 0), 1);
}

/** Height of the sweep slab over the target; null while the sweep is not in flight (0 and 1, including Reduced_Motion). */
export function sweepHeight(progress: number, buildingHeight: number): number | null {
  if (!Number.isFinite(progress) || progress <= 0 || progress >= 1) return null;
  return progress * Math.max(buildingHeight, 0);
}

export interface PatchSweep {
  readonly mesh: THREE.Mesh;
  /** state is phaseState("patch" | "rollback", ...); affectedCount is the length of the reveal order. */
  update(state: PhaseState, affectedCount: number, position: SweepPosition | null): void;
  dispose(): void;
}

/** A flat --safe slab that rises over the target Building while it is patched (or un-patched). */
export function createPatchSweep(scene: THREE.Scene): PatchSweep {
  const geometry = new THREE.BoxGeometry(SLAB_SIZE, SLAB_THICKNESS, SLAB_SIZE);
  const material = new THREE.MeshBasicMaterial({
    color: new THREE.Color(PALETTE.safe),
    transparent: true,
    opacity: SLAB_OPACITY,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.visible = false;
  scene.add(mesh);
  return {
    mesh,
    update(state, affectedCount, position) {
      const y = position == null ? null : sweepHeight(sweepProgress(state, affectedCount), position.height);
      mesh.visible = y != null;
      if (position == null || y == null) return;
      mesh.position.set(position.x, y, position.z);
    },
    dispose() {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
