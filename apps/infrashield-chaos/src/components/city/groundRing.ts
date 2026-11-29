import * as THREE from "three";
import { PALETTE } from "../../design/tokens.ts";

// --- Constants ---
const RING_INNER = 0.9;
const RING_OUTER = 1;
const RING_SEGMENTS = 64;
const GROUND_LIFT = 0.04;
const MAX_RADIUS = 14;
const MIN_RADIUS = 1;

export interface RingPulse {
  readonly visible: boolean;
  readonly radius: number;
  readonly opacity: number;
}

/** One expanding, fading pulse over progress (0..1). Hidden at 0 and at 1 (including the Reduced_Motion end state). */
export function groundRingPulse(progress: number): RingPulse {
  if (!Number.isFinite(progress) || progress <= 0 || progress >= 1) {
    return { visible: false, radius: MIN_RADIUS, opacity: 0 };
  }
  return { visible: true, radius: MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * progress, opacity: 1 - progress };
}

export interface GroundRing {
  readonly mesh: THREE.Mesh;
  /** progress is PhaseState.groundRingProgress; position is the target's ground position, or null. */
  update(progress: number, position: { readonly x: number; readonly z: number } | null): void;
  dispose(): void;
}

/** A flat --danger ring on the ground that pulses once from the faulted target. */
export function createGroundRing(scene: THREE.Scene): GroundRing {
  const geometry = new THREE.RingGeometry(RING_INNER, RING_OUTER, RING_SEGMENTS);
  const material = new THREE.MeshBasicMaterial({
    color: new THREE.Color(PALETTE.danger),
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;
  scene.add(mesh);
  return {
    mesh,
    update(progress, position) {
      const pulse = groundRingPulse(progress);
      mesh.visible = pulse.visible && position != null;
      if (!mesh.visible || position == null) return;
      mesh.position.set(position.x, GROUND_LIFT, position.z);
      mesh.scale.setScalar(pulse.radius);
      material.opacity = pulse.opacity;
    },
    dispose() {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
