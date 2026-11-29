import * as THREE from "three";
import { PALETTE } from "../../design/tokens.ts";
import { driftOffset } from "./atmosphereDrift.ts";
import type { EmberBounds } from "./emberField.ts";

// --- Types ---

export interface FogLayer {
  readonly group: THREE.Group;
  tick(time: number): void;
  dispose(): void;
}

// --- Constants ---

export const FOG_PLANE_COUNT = 8;
const TEXTURE_SIZE = 32;
const FOG_OPACITY = 0.14;
const MIN_PLANE_SIZE = 8;

// --- Helpers ---

/** White radial falloff in the alpha channel; the material color tints it. */
function softDiscTexture(): THREE.DataTexture {
  const data = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE * 4);
  const half = TEXTURE_SIZE / 2;
  for (let y = 0; y < TEXTURE_SIZE; y++) {
    for (let x = 0; x < TEXTURE_SIZE; x++) {
      const d = Math.hypot((x + 0.5 - half) / half, (y + 0.5 - half) / half);
      const alpha = Math.max(0, 1 - d);
      const i = (y * TEXTURE_SIZE + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(alpha * alpha * 255);
    }
  }
  const texture = new THREE.DataTexture(data, TEXTURE_SIZE, TEXTURE_SIZE, THREE.RGBAFormat);
  texture.needsUpdate = true;
  return texture;
}

// --- Factory ---

/**
 * Horizontal fog sheets spread through the dungeon volume. Each sheet's
 * position is its home plus `driftOffset`, so skipping `tick` (or reduced
 * motion) leaves the fog static at its home positions.
 */
export function createFogLayer(scene: THREE.Scene, bounds: EmberBounds, reducedMotion: boolean): FogLayer {
  const [minX, minY, minZ] = bounds.min;
  const [maxX, maxY, maxZ] = bounds.max;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  const size = Math.max(spanX, spanZ, MIN_PLANE_SIZE) * 0.5;

  const texture = softDiscTexture();
  const geometry = new THREE.PlaneGeometry(size, size);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: new THREE.Color(PALETTE.spectral).lerp(new THREE.Color(PALETTE.void), 0.7),
    transparent: true,
    opacity: FOG_OPACITY,
    depthWrite: false,
    fog: false,
  });

  const group = new THREE.Group();
  const homes: THREE.Vector3[] = [];
  for (let i = 0; i < FOG_PLANE_COUNT; i++) {
    const t = (i + 0.5) / FOG_PLANE_COUNT;
    const home = new THREE.Vector3(
      minX + ((i * 0.618) % 1) * spanX,
      minY + t * Math.max(maxY - minY, 1),
      minZ + ((i * 0.382 + 0.2) % 1) * spanZ,
    );
    homes.push(home);
    const sheet = new THREE.Mesh(geometry, material);
    sheet.position.copy(home);
    group.add(sheet);
  }
  scene.add(group);

  return {
    group,
    tick(time: number) {
      group.children.forEach((sheet, i) => {
        const offset = driftOffset(time, reducedMotion, i);
        sheet.position.set(homes[i].x + offset.x, homes[i].y, homes[i].z + offset.z);
      });
    },
    dispose() {
      scene.remove(group);
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
