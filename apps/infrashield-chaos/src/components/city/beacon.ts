import * as THREE from "three";
import { PALETTE } from "../../design/tokens.ts";

// --- Constants ---
const BEACON_RADIUS = 0.5;
const BEACON_HEIGHT = 1.2;
const RADIANS_PER_MS = (Math.PI * 2) / 1000;

export interface BeaconPosition {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Rotation angle in radians; 0 under Reduced_Motion so the beacon is static. */
export function beaconAngle(elapsedMs: number, reducedMotion: boolean): number {
  if (reducedMotion || !Number.isFinite(elapsedMs)) return 0;
  return (Math.max(elapsedMs, 0) * RADIANS_PER_MS) % (Math.PI * 2);
}

export interface Beacon {
  readonly mesh: THREE.Mesh;
  /** beaconOn comes from PhaseState; position is the target roof, or null when there is no target. */
  update(beaconOn: boolean, position: BeaconPosition | null, elapsedMs: number, reducedMotion: boolean): void;
  dispose(): void;
}

/** A red half-cone lamp (open on one side, so rotation reads as a sweeping beam) on the roof. */
export function createBeacon(scene: THREE.Scene): Beacon {
  const geometry = new THREE.ConeGeometry(BEACON_RADIUS, BEACON_HEIGHT, 12, 1, false, 0, Math.PI);
  const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.danger), side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.visible = false;
  scene.add(mesh);
  return {
    mesh,
    update(beaconOn, position, elapsedMs, reducedMotion) {
      mesh.visible = beaconOn && position != null;
      if (position == null) return;
      mesh.position.set(position.x, position.y + BEACON_HEIGHT / 2, position.z);
      mesh.rotation.y = beaconAngle(elapsedMs, reducedMotion);
    },
    dispose() {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
