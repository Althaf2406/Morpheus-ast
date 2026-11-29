import * as THREE from "three";
import { PALETTE } from "../../design/tokens.ts";

/** Where one monster's shadow lies: its footprint centre on the room floor. */
export interface ShadowSpot {
  readonly x: number;
  readonly floorY: number;
  readonly z: number;
  readonly radius: number;
}

export interface ShadowDiscs {
  readonly mesh: THREE.InstancedMesh;
  dispose(): void;
}

// --- Constants ---
const SHADOW_OPACITY = 0.5;
/** Lift above the floor to avoid z-fighting. */
const FLOOR_LIFT = 0.02;

/** One InstancedMesh (one draw call) holding a flat dark disc under every monster. */
export function createShadowDiscs(spots: readonly ShadowSpot[]): ShadowDiscs {
  const geometry = new THREE.CircleGeometry(1, 24);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    color: PALETTE.void,
    opacity: SHADOW_OPACITY,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const matrix = new THREE.Matrix4();
  spots.forEach((spot, i) => {
    matrix.makeScale(spot.radius, 1, spot.radius).setPosition(spot.x, spot.floorY + FLOOR_LIFT, spot.z);
    mesh.setMatrixAt(i, matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.renderOrder = -1;
  return {
    mesh,
    dispose() {
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
