import * as THREE from "three";
import { PALETTE } from "../../design/tokens.ts";
import type { InstanceSpot } from "./monsterPicker.ts";

export interface SummoningCircle {
  /** The ring mesh (exposed so callers and tests can read its visibility and position). */
  readonly mesh: THREE.Mesh;
  show(spot: InstanceSpot): void;
  hide(): void;
  /** Rotates the ring; a no-op under reduced motion. */
  tick(time: number): void;
  dispose(): void;
}

// --- Constants ---
/** Ring radii relative to the monster's own radius. */
const INNER_SCALE = 1.2;
const OUTER_SCALE = 1.6;
const OPACITY = 0.7;
const SPIN_SPEED = 0.6;
const SEGMENTS = 48;
/** Number of glyph notches cut into the ring by the dashed second ring. */
const GLYPH_COUNT = 8;

/**
 * A flat ember ring on the floor under the selected monster. Adds one mesh
 * (one draw call) and no lights. Rotation is frozen when `reducedMotion` is set.
 */
export function createSummoningCircle(
  scene: THREE.Scene,
  reducedMotion: boolean
): SummoningCircle {
  const geometry = new THREE.RingGeometry(INNER_SCALE, OUTER_SCALE, SEGMENTS, 1, 0, Math.PI * 2);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    color: PALETTE.ember,
    opacity: OPACITY,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.visible = false;
  mesh.renderOrder = 9;
  scene.add(mesh);
  const notch = (Math.PI * 2) / GLYPH_COUNT;
  return {
    mesh,
    show(spot) {
      // Sit at the monster's base, tracking its horizontal position.
      mesh.position.set(spot.position.x, spot.position.y - spot.radius, spot.position.z);
      mesh.scale.setScalar(spot.radius);
      mesh.visible = true;
    },
    hide() {
      mesh.visible = false;
    },
    tick(time) {
      if (reducedMotion || !mesh.visible) return;
      mesh.rotation.y = (time * SPIN_SPEED) % notch;
    },
    dispose() {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
