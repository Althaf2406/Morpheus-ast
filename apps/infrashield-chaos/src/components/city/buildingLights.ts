import * as THREE from "three";
import { PALETTE } from "../../design/tokens.ts";
// --- Constants ---
/** Per-building light state read by the window shader (aState) and the roof outline color. */
export const LIGHT_HEALTHY  = 0;
export const LIGHT_AFFECTED = 1;
export const LIGHT_TARGET   = 2;
export type LightState = typeof LIGHT_HEALTHY | typeof LIGHT_AFFECTED | typeof LIGHT_TARGET;
const ROOF_HEALTHY  = new THREE.Color(PALETTE.rail);
const ROOF_AFFECTED = new THREE.Color(PALETTE.caution);
export interface BuildingLights {
  /** Light state of every building by id: windows follow aState, the roof outline is caution only when affected. */
  readonly states: () => readonly LightState[];
  /** Sets one building's state; unknown ids are ignored and unchanged states cost nothing. */
  setState(id: string, state: LightState): void;
  /** Returns every building to healthy sodium windows and a rail roof outline. */
  reset(): void;
  readonly isDisposed: () => boolean;
  /** Marks the layer unusable; called by the building layer's own dispose. */
  release(): void;
}
/** Drives the instanced state attribute of the body mesh and the instance colors of the roof mesh. */
export function createBuildingLights(
  ids: readonly string[],
  state: THREE.InstancedBufferAttribute,
  roof: THREE.InstancedMesh,
): BuildingLights {
  const indexOf = new Map(ids.map((id, i) => [id, i]));
  const roofColor = (s: LightState): THREE.Color => (s === LIGHT_AFFECTED ? ROOF_AFFECTED : ROOF_HEALTHY);
  ids.forEach((_, i) => roof.setColorAt(i, ROOF_HEALTHY));
  let disposed = false;
  const write = (i: number, next: LightState): boolean => {
    if (state.array[i] === next) return false;
    state.array[i] = next;
    roof.setColorAt(i, roofColor(next));
    return true;
  };
  const flush = (): void => {
    state.needsUpdate = true;
    if (roof.instanceColor) roof.instanceColor.needsUpdate = true;
  };
  return {
    states: () => Array.from(state.array, (v) => v as LightState),
    setState(id, next) {
      const i = indexOf.get(id);
      if (i !== undefined && write(i, next)) flush();
    },
    reset() {
      let changed = false;
      ids.forEach((_, i) => { changed = write(i, LIGHT_HEALTHY) || changed; });
      if (changed) flush();
    },
    isDisposed: () => disposed,
    release: () => { disposed = true; },
  };
}
/** The lights of the night-building layer in a scene, or null when none is present. */
export function findBuildingLights(scene: THREE.Scene): BuildingLights | null {
  for (const child of scene.children) {
    const lights: unknown = child.userData.lights;
    if (child instanceof THREE.InstancedMesh && lights !== undefined && lights !== null) {
      return lights as BuildingLights;
    }
  }
  return null;
}
