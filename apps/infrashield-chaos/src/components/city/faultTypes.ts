import * as THREE from "three";
import type { CityNode, CityEdge } from "../../adapter.ts";
import { PALETTE } from "../../design/tokens.ts";
import type { AnimationPhase, PhaseState } from "./phaseReducer.ts";
// --- Constants (night palette: dark concrete is "healthy", never neon) ---
export const COLOR_FAULTED  = new THREE.Color(PALETTE.danger);
export const COLOR_AFFECTED = new THREE.Color(PALETTE.caution);
export const COLOR_HEALTHY  = new THREE.Color(PALETTE.board);
export const FADE_DURATION  = 0.6; // seconds
export const FLICKER_MS     = 90;  // half-period of the affected-building flicker
// --- Public handle types ---
export interface FaultAnimationHandle {
  animateTick: (elapsedTime: number) => void;
  dispose: () => void;
  /** Exposed for testing: ids of affected buildings currently shown in the caution color. */
  revealedAffectedIds: () => ReadonlySet<string>;
  /** Exposed for testing: all scene objects added by this handle. */
  addedObjects: () => readonly THREE.Object3D[];
}
export interface BuildParams {
  nodes: readonly CityNode[];
  edges: readonly CityEdge[];
  positions: Map<string, THREE.Vector3>;
  scene: THREE.Scene;
  reducedMotion: boolean;
  /** Defaults to "fault". */
  phase?: AnimationPhase;
  /** Defaults to the faulted node. */
  targetId?: string | null;
  /** Reveal_Order; defaults to the affected nodes in layout order. */
  affectedOrder?: readonly string[];
  /** Parent of the screen-edge strobe; no strobe without it. */
  strobeParent?: HTMLElement;
  /** Fired once each time a cascade building is revealed (capped by buildFaultAnimation). */
  onCascadeReveal?: () => void;
  /** Receives the PhaseState computed for each tick (the one cascade timing source). */
  onPhase?: (state: PhaseState) => void;
}
