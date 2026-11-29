import * as THREE from "three";
import type { CityEdge } from "../../adapter.ts";
import { groundPoint, setSegmentPose } from "./instancePose.ts";
import { COLOR_FAULTED, FADE_DURATION } from "./faultTypes.ts";
// --- Constants ---
const EDGE_WIDTH    = 0.06;
const START_OPACITY = 0.9;
export interface FadeLayer {
  readonly mesh: THREE.InstancedMesh | null;
  /** Seconds since the fault began. */
  tick(localS: number): void;
  dispose(): void;
}
/** One instanced mesh for the roads touching the faulted building; they fade out in red. Nothing under Reduced_Motion. */
export function createFadeLayer(
  scene: THREE.Scene,
  edges: readonly CityEdge[],
  positions: ReadonlyMap<string, THREE.Vector3>,
  targetId: string | null,
  reducedMotion: boolean,
): FadeLayer {
  const ends = edges
    .filter((e) => targetId !== null && (e.sourceId === targetId || e.targetId === targetId))
    .map((e) => [positions.get(e.sourceId), positions.get(e.targetId)] as const)
    .filter((pair): pair is readonly [THREE.Vector3, THREE.Vector3] => pair[0] != null && pair[1] != null);
  if (reducedMotion || ends.length === 0) return { mesh: null, tick: () => undefined, dispose: () => undefined };
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshBasicMaterial({ color: COLOR_FAULTED, transparent: true, opacity: START_OPACITY });
  const mesh = new THREE.InstancedMesh(geometry, material, ends.length);
  ends.forEach(([a, b], i) => setSegmentPose(mesh, i, groundPoint(a), groundPoint(b), EDGE_WIDTH));
  scene.add(mesh);
  return {
    mesh,
    tick(localS) {
      const progress = Math.min(Math.max(localS / FADE_DURATION, 0), 1);
      material.opacity = START_OPACITY * (1 - progress);
      mesh.visible = progress < 1;
    },
    dispose() {
      scene.remove(mesh);
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
