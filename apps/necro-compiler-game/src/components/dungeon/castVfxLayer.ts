import * as THREE from "three";
import { PALETTE } from "../../design/tokens.ts";
import { castVfxState, type VfxDirection } from "./castVfx.ts";
import type { InstanceSpot } from "./monsterPicker.ts";

// --- Types ---

/** The spell in flight, as read from `SpellState.pending` (never written). */
export interface VfxPending {
  readonly kind: VfxDirection;
  readonly entityId: string;
}

/** Receivers for the effects that live outside this layer (monster shader, room tint, HUD). */
export interface CastVfxSink {
  /** Upward dissolve uniform of one monster, 0..1; `null` entity resets every monster. */
  setDissolve(entityId: string | null, value: number): void;
  /** Room tint cross-fade for the room of the monster, 0..1. */
  setRoomTintFade(entityId: string | null, value: number): void;
  /** True while the tally counter flash class should be applied. */
  setTallyFlash(active: boolean): void;
}

export interface CastVfxLayer {
  /** Pass `SpellState.pending`; a new value resets the local clock, `null` hides the layer. */
  setPending(pending: VfxPending | null): void;
  /** Registered with `useTickRegistry`; `time` is the shared clock in seconds. */
  tick(time: number): void;
  dispose(): void;
}

export interface CastVfxLayerOptions {
  readonly scene: THREE.Scene;
  readonly reducedMotion: boolean;
  readonly locate: (entityId: string) => InstanceSpot | null;
  readonly sink: CastVfxSink;
}

// --- Constants ---
const BEAM_HEIGHT = 6;
const BEAM_RADIUS = 0.35;
const BEAM_OPACITY = 0.7;
const BURST_GROWTH = 1.5;
const BURST_OPACITY = 0.6;
const MS_PER_SECOND = 1000;

function additive(color: string, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
}

/** One pooled beam and one pooled burst mesh, reused for every cast and undo. No lights. */
export function createCastVfxLayer(options: CastVfxLayerOptions): CastVfxLayer {
  const { scene, reducedMotion, locate, sink } = options;

  const beamGeometry = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true);
  const burstGeometry = new THREE.SphereGeometry(1, 16, 12);
  const beamMaterial = additive(PALETTE.spectral, 0);
  const burstMaterial = additive(PALETTE.emberGlow, 0);
  const beam = new THREE.Mesh(beamGeometry, beamMaterial);
  const burst = new THREE.Mesh(burstGeometry, burstMaterial);
  for (const mesh of [beam, burst]) {
    mesh.visible = false;
    mesh.renderOrder = 11;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }

  let pending: VfxPending | null = null;
  let startTime: number | null = null;

  const hide = () => {
    beam.visible = false;
    burst.visible = false;
    sink.setDissolve(null, 0);
    sink.setRoomTintFade(null, 0);
    sink.setTallyFlash(false);
  };

  return {
    setPending(next) {
      if (next === pending) return;
      pending = next;
      startTime = null;
      if (next === null) hide();
    },
    tick(time) {
      if (pending === null) return;
      startTime ??= time;
      const elapsedMs = (time - startTime) * MS_PER_SECOND;
      const state = castVfxState(elapsedMs, pending.kind, reducedMotion);
      const spot = locate(pending.entityId);
      if (spot === null) {
        hide();
        return;
      }
      const { position, radius } = spot;
      beam.visible = burst.visible = true;
      beam.position.set(position.x, position.y + BEAM_HEIGHT / 2, position.z);
      beam.scale.set(BEAM_RADIUS * (0.4 + 0.6 * state.beam), BEAM_HEIGHT, BEAM_RADIUS * (0.4 + 0.6 * state.beam));
      beamMaterial.opacity = BEAM_OPACITY * state.beam;
      burst.position.copy(position);
      burst.scale.setScalar(radius * (1 + BURST_GROWTH * state.burst));
      burstMaterial.opacity = BURST_OPACITY * (1 - state.burst);
      sink.setDissolve(pending.entityId, state.dissolve);
      sink.setRoomTintFade(pending.entityId, state.roomTintFade);
      // The flash is a transition cue: absent once the effect is at an end state.
      sink.setTallyFlash(state.tallyFlash > 0 && state.tallyFlash < 1);
    },
    dispose() {
      pending = null;
      hide();
      scene.remove(beam, burst);
      beamGeometry.dispose();
      burstGeometry.dispose();
      beamMaterial.dispose();
      burstMaterial.dispose();
    },
  };
}
