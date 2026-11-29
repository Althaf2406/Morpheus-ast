import type * as THREE from "three";
import { findBuildingLights, LIGHT_AFFECTED, LIGHT_HEALTHY, LIGHT_TARGET } from "./buildingLights.ts";
import type { BuildingLights, LightState } from "./buildingLights.ts";
import { FLICKER_MS } from "./faultTypes.ts";
import type { AnimationPhase, PhaseState } from "./phaseReducer.ts";
export type ShellLook = "hidden" | "dark" | "caution";
export interface ShellSpec {
  readonly id: string;
  readonly kind: "target" | "affected";
  readonly x: number;
  readonly z: number;
  readonly height: number;
  readonly width: number;
}
// --- Pure look ---
/**
 * What a building's lights show. The target is dark (lights cut) until relit; an affected building
 * flickers while the cascade reaches it, then stays caution until it is re-lit. "hidden" means normal sodium lights.
 */
export function shellLook(
  spec: Pick<ShellSpec, "id" | "kind">,
  phase: AnimationPhase,
  state: PhaseState,
  order: readonly string[],
  elapsedMs: number,
): ShellLook {
  if (spec.kind === "target") return state.targetLit ? "hidden" : "dark";
  if (state.litAffectedIds.includes(spec.id)) return "caution";
  const reaching = phase === "fault" && !state.targetLit && order[state.litAffectedIds.length] === spec.id;
  if (reaching && Math.floor(Math.max(elapsedMs, 0) / FLICKER_MS) % 2 === 0) return "caution";
  return "hidden";
}
// --- Layer: drives the night buildings' window state and roof outline (no meshes of its own) ---
export interface ShellLayer {
  /** Sets the look per spec index; only changed buildings are rewritten. */
  apply(looks: readonly ShellLook[]): void;
  /** Looks currently shown per spec index. */
  shown(): readonly ShellLook[];
  /** Relights every building back to sodium. */
  dispose(): void;
}
const STATE_OF_LOOK: Readonly<Record<ShellLook, LightState>> = {
  hidden: LIGHT_HEALTHY,
  caution: LIGHT_AFFECTED,
  dark: LIGHT_TARGET,
};
/** Attaches to the night-building layer already in the scene; without one, apply only records the looks. */
export function createShellLayer(scene: THREE.Scene, specs: readonly ShellSpec[]): ShellLayer {
  const shown: ShellLook[] = specs.map(() => "hidden");
  let lights: BuildingLights | null = null;
  const current = (): BuildingLights | null => {
    if (lights === null || lights.isDisposed()) {
      lights = findBuildingLights(scene);
      if (lights !== null) lights.reset(); // fresh lights start healthy; the next apply rewrites every non-healthy look
    }
    return lights;
  };
  return {
    apply(looks) {
      const before = lights;
      const active = current();
      if (active !== before) shown.fill("hidden");
      looks.forEach((look, i) => {
        if (i >= specs.length || shown[i] === look) return;
        shown[i] = look;
        active?.setState(specs[i].id, STATE_OF_LOOK[look]);
      });
    },
    shown: () => shown,
    dispose() {
      const active = current();
      if (active !== null) specs.forEach((s) => active.setState(s.id, LIGHT_HEALTHY));
    },
  };
}
