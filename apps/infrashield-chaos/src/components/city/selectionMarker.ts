import * as THREE from "three";
import { PALETTE } from "../../design/tokens.ts";

// --- Constants ---
const RING_INNER = 1;
const RING_OUTER = 1.25;
const RING_SEGMENTS = 48;
const GROUND_LIFT = 0.03;
const MARKER_RADIUS = 3.6;

/** Ground position of the selection marker, or null (hidden) when nothing valid is selected. */
export function selectionMarkerPosition(
  selectedId: string | null,
  positions: ReadonlyMap<string, { readonly x: number; readonly z: number }>,
): { readonly x: number; readonly z: number } | null {
  if (selectedId == null) return null;
  const pos = positions.get(selectedId);
  return pos == null ? null : { x: pos.x, z: pos.z };
}

export interface SelectionMarker {
  readonly mesh: THREE.Mesh;
  update(
    selectedId: string | null,
    positions: ReadonlyMap<string, { readonly x: number; readonly z: number }>,
  ): void;
  dispose(): void;
}

/** A flat --caution ring on the ground that follows the selected building. */
export function createSelectionMarker(scene: THREE.Scene): SelectionMarker {
  const geometry = new THREE.RingGeometry(RING_INNER, RING_OUTER, RING_SEGMENTS);
  const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.caution), side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.setScalar(MARKER_RADIUS);
  mesh.visible = false;
  scene.add(mesh);
  return {
    mesh,
    update(selectedId, positions) {
      const pos = selectionMarkerPosition(selectedId, positions);
      mesh.visible = pos != null;
      if (pos != null) mesh.position.set(pos.x, GROUND_LIFT, pos.z);
    },
    dispose() {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
