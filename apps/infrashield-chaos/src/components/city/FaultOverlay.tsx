import { useEffect } from "react";
import type * as THREE from "three";
import type { CityEdge, CityNode } from "../../adapter.ts";
import { getAudioEngine } from "../../audio";
import { publishSceneSync } from "./sceneSync.ts";
import type { PhaseTrack } from "./scenePhase.ts";
import { buildFaultAnimation } from "./useFaultAnimation.ts";
interface Props {
  readonly nodes: readonly CityNode[];
  readonly edges: readonly CityEdge[];
  readonly positions: Map<string, THREE.Vector3>;
  readonly scene: THREE.Scene;
  readonly track: PhaseTrack;
  readonly reducedMotion: boolean;
  readonly registerTick: (id: string, tick: ((elapsed: number) => void) | null) => void;
}
/**
 * Builds the fault, patch or rollback visuals for the current Animation_Phase and hooks them into the
 * Render_Loop. The clock restarts whenever the track changes. The same PhaseState is published for the Annunciator.
 */
export function FaultOverlay({ nodes, edges, positions, scene, track, reducedMotion, registerTick }: Props) {
  useEffect(() => {
    if (track.phase === "idle") return;
    const engine = getAudioEngine();
    const handle = buildFaultAnimation({
      nodes,
      edges,
      positions,
      scene,
      reducedMotion,
      phase: track.phase,
      targetId: track.targetId,
      affectedOrder: track.order,
      strobeParent: document.body,
      onCascadeReveal: () => engine.playCascadeTick(),
      onPhase: (state) => publishSceneSync({ phase: track.phase, targetId: track.targetId, order: track.order, state }),
    });
    registerTick("fault-anim", handle.animateTick);
    return () => {
      registerTick("fault-anim", null);
      publishSceneSync(null);
      handle.dispose();
    };
  }, [nodes, edges, positions, scene, track, reducedMotion, registerTick]);
  return null;
}
