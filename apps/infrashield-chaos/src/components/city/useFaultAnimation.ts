import type { Object3D } from "three";
import { buildingHeight, buildingWidth } from "../../layout/buildingScale.ts";
import { createFadeLayer } from "./faultFades.ts";
import { createFaultEffects } from "./faultEffects.ts";
import { createShellLayer } from "./faultShells.ts";
import type { ShellSpec } from "./faultShells.ts";
import { createFaultTick } from "./faultTick.ts";
import type { BuildParams, FaultAnimationHandle } from "./faultTypes.ts";
export { COLOR_AFFECTED, COLOR_FAULTED, COLOR_HEALTHY } from "./faultTypes.ts";
export type { BuildParams, FaultAnimationHandle } from "./faultTypes.ts";
// --- Constants ---
export const MAX_CASCADE_TICKS = 12;
/** Wraps a callback so it forwards at most `cap` calls; later calls are dropped. */
export function capCascadeReveal(
  callback: (() => void) | undefined,
  cap: number = MAX_CASCADE_TICKS
): (() => void) | undefined {
  if (!callback) return undefined;
  let count = 0;
  return () => {
    count += 1;
    if (count <= cap) callback();
  };
}
/**
 * Creates every Three.js object of the fault, patch and rollback visuals and returns a tick
 * plus a dispose handle. The tick is registered with the scene's single Render_Loop.
 * Affected and target buildings are lit through the night-building instance state, so draw calls do not grow with the cascade.
 */
export function buildFaultAnimation(params: BuildParams): FaultAnimationHandle {
  const { scene, nodes, edges, positions, reducedMotion } = params;
  const phase = params.phase ?? "fault";
  const targetId = params.targetId !== undefined ? params.targetId : nodes.find((n) => n.isFaulted)?.id ?? null;
  const order = params.affectedOrder ?? nodes.filter((n) => n.isAffected).map((n) => n.id);
  const specs: ShellSpec[] = [];
  const addSpec = (id: string, kind: ShellSpec["kind"]): void => {
    const node = nodes.find((n) => n.id === id);
    const pos = positions.get(id);
    if (node == null || pos == null) return;
    specs.push({ id, kind, x: pos.x, z: pos.z, height: buildingHeight(node.complexity), width: buildingWidth(node.complexity) });
  };
  if (targetId !== null) addSpec(targetId, "target");
  order.forEach((id) => addSpec(id, "affected"));
  const targetSpec = specs.find((s) => s.kind === "target");
  const shells = createShellLayer(scene, specs);
  const fades = createFadeLayer(scene, edges, positions, phase === "patch" ? null : targetId, reducedMotion);
  const effects = createFaultEffects(scene, reducedMotion, params.strobeParent);
  const driven = createFaultTick({
    phase, reducedMotion, order, specs, shells, fades, effects,
    target: targetSpec === undefined ? null : { x: targetSpec.x, z: targetSpec.z, height: targetSpec.height },
    onCascadeReveal: capCascadeReveal(params.onCascadeReveal),
    onPhase: params.onPhase,
  });
  const objects: Object3D[] = [...effects.objects, ...(fades.mesh === null ? [] : [fades.mesh])];
  return {
    animateTick: driven.tick,
    dispose: () => {
      shells.dispose();
      fades.dispose();
      effects.dispose();
      objects.length = 0;
    },
    revealedAffectedIds: driven.revealed,
    addedObjects: () => objects,
  };
}
