import * as THREE from "three";
import { PALETTE } from "../../design/tokens.ts";
import { castVfxState, pulse, type CastVfxState, type VfxDirection } from "./castVfx.ts";
import { createVfxMeshes, setGlow } from "./castVfxMeshes.ts";
import { PARTICLE_COUNT, writeParticles } from "./castVfxParticles.ts";
import type { InstanceSpot } from "./monsterPicker.ts";
// --- Types ---
/** The spell in flight, as read from `SpellState.pending` (never written). */
export interface VfxPending {
  readonly kind: VfxDirection;
  readonly entityId: string;
}
/** Receivers for the effects that live outside this layer (monster shader, room tint, HUD). */
export interface CastVfxSink {
  /** Upward dissolve of one monster, 0..1, owned by the effect while it plays; `null` entity releases it. */
  setDissolve(entityId: string | null, value: number): void;
  /** Size multiplier of one monster (anticipation swell); `null` entity restores every monster. */
  setScale?(entityId: string | null, factor: number): void;
  /** Room tint cross-fade for the room of the monster, 0..1. */
  setRoomTintFade(entityId: string | null, value: number): void;
  /** True while the tally counter flash class should be applied. */
  setTallyFlash(active: boolean): void;
}
export interface CastVfxLayer {
  /** Pass `SpellState.pending`; a new value restarts the clock (at `startTime` when given), `null` hides the layer. */
  setPending(pending: VfxPending | null, startTime?: number): void;
  /** Registered with `useTickRegistry`; `time` is the shared clock in seconds. */
  tick(time: number): void;
  dispose(): void;
}
export interface CastVfxLayerOptions {
  readonly scene: THREE.Scene;
  readonly reducedMotion: boolean;
  readonly locate: (entityId: string) => InstanceSpot | null;
  readonly sink: CastVfxSink;
  /** Used to aim the beam from the viewer's side (where the Altar is) down onto the monster. */
  readonly camera?: THREE.Camera;
  /** Floor height under a monster; defaults to one radius below its centre. */
  readonly floorY?: (entityId: string) => number | null;
  /** Screen shake offset in CSS px; never called under Reduced_Motion. */
  readonly shake?: (dx: number, dy: number) => void;
}
// --- Constants ---
const MS_PER_SECOND = 1000;
const SWELL = 0.15;
const SHAKE_PX = 2;
/** Floor slab thickness plus a small gap, so the flash and column sit on the slab top. */
const FLOOR_LIFT = 0.2;
const COLORS = {
  ember: new THREE.Color(PALETTE.ember),
  emberGlow: new THREE.Color(PALETTE.emberGlow),
  ecto: new THREE.Color(PALETTE.ectoplasm),
  white: new THREE.Color(PALETTE.bone),
  violet: new THREE.Color(PALETTE.spectral).multiplyScalar(0.55),
  violetDeep: new THREE.Color(PALETTE.spectral).multiplyScalar(0.3),
};
const UP = new THREE.Vector3(0, 1, 0);
/** Beam origin: high above the monster and toward the viewer, so it never reads as a disc from above. */
function beamOrigin(target: THREE.Vector3, radius: number, camera: THREE.Camera | undefined): THREE.Vector3 {
  const toward = camera === undefined ? new THREE.Vector3(0, 0, 1) : camera.position.clone().sub(target).setY(0);
  if (toward.lengthSq() < 1e-6) toward.set(0, 0, 1);
  const reach = Math.max(radius * 5, 3);
  return target.clone().addScaledVector(toward.normalize(), reach * 0.7).addScaledVector(UP, reach * 1.3);
}
/** Pooled flare, beam, column, floor flash and particles, reused for every cast and undo. No lights. */
export function createCastVfxLayer(options: CastVfxLayerOptions): CastVfxLayer {
  const { scene, reducedMotion, locate, sink, camera, floorY, shake } = options;
  const meshes = createVfxMeshes(scene, PARTICLE_COUNT);
  let pending: VfxPending | null = null;
  let startTime: number | null = null;
  let spot: { center: THREE.Vector3; radius: number; floor: number; origin: THREE.Vector3 } | null = null;
  const hide = () => {
    meshes.hideAll();
    sink.setScale?.(null, 1);
    sink.setDissolve(null, 0);
    sink.setRoomTintFade(null, 0);
    sink.setTallyFlash(false);
    shake?.(0, 0);
  };
  const draw = (state: CastVfxState, entityId: string, undo: boolean) => {
    if (spot === null) return;
    const { center, radius, floor, origin } = spot;
    const hot = undo ? COLORS.violet : COLORS.emberGlow;
    const warm = undo ? COLORS.violetDeep : COLORS.ember;
    // (a) Anticipation: ember flare and a 1.15 swell, fading out while the beam lands.
    const swell = state.anticipation * state.anticipation * (3 - 2 * state.anticipation);
    sink.setScale?.(entityId, state.dissolve >= 1 ? 1 : 1 + SWELL * swell);
    meshes.flare.position.copy(center);
    meshes.flare.scale.setScalar(radius * (1 + SWELL * swell) * 1.05);
    setGlow(meshes.flare, hot, 0.9 * swell * (1 - state.beam) + 0.5 * pulse(state.burst, 0.05));
    // (b) Beam: shoots from the origin to the monster in its first third, then holds and fades.
    const shown = pulse(state.beam, 0.2);
    const end = origin.clone().lerp(center, Math.min(1, state.beam * 3));
    const span = end.clone().sub(origin);
    for (const [mesh, strength] of [[meshes.beamCore, 1.8], [meshes.beamHalo, 0.45]] as const) {
      mesh.position.copy(origin).addScaledVector(span, 0.5);
      mesh.quaternion.setFromUnitVectors(UP, span.clone().normalize());
      mesh.scale.set(1, Math.max(span.length(), 1e-3), 1);
      setGlow(mesh, mesh === meshes.beamCore ? hot : warm, strength * shown);
    }
    // (c, d) Burst and ectoplasm particles.
    meshes.points.visible = writeParticles(meshes.particles, {
      center, radius, burst: state.burst, dissolve: state.dissolve,
      burstColor: warm, burstHot: hot, ectoColor: COLORS.ecto,
    });
    sink.setDissolve(entityId, state.dissolve * state.dissolve * (3 - 2 * state.dissolve));
    // (d) Rising ectoplasm light column.
    meshes.column.position.set(center.x, floor, center.z);
    meshes.column.scale.set(radius * 0.65, Math.max(1e-3, radius * 12 * (1 - (1 - state.column) ** 2)), radius * 0.65);
    setGlow(meshes.column, COLORS.ecto, 0.6 * Math.sin(Math.PI * state.column));
    // (e) Soft flash on the room floor, and a 2px shake.
    meshes.floor.position.set(center.x, floor, center.z);
    meshes.floor.scale.setScalar(radius * (3 + 2 * state.flash));
    setGlow(meshes.floor, undo ? COLORS.violet : COLORS.white, 1.4 * pulse(state.flash, 0.08));
    if (shake !== undefined && !reducedMotion) {
      const amp = state.shake > 0 && state.shake < 1 ? SHAKE_PX * (1 - state.shake) : 0;
      shake(Math.round(amp * Math.sin(state.shake * 47)), Math.round(amp * Math.cos(state.shake * 61)));
    }
  };
  return {
    setPending(next, start) {
      if (next === pending) return;
      if (pending !== null) hide();
      pending = next;
      startTime = start ?? null;
      spot = null;
      if (next === null) hide();
    },
    tick(time) {
      if (pending === null) return;
      startTime ??= time;
      if (spot === null) {
        const found = locate(pending.entityId);
        if (found === null) { hide(); return; }
        const center = found.position.clone();
        const floor = (floorY?.(pending.entityId) ?? center.y - found.radius) + FLOOR_LIFT;
        spot = { center, radius: found.radius, floor, origin: beamOrigin(center, found.radius, camera) };
      }
      const state = castVfxState((time - startTime) * MS_PER_SECOND, pending.kind, reducedMotion);
      draw(state, pending.entityId, pending.kind === "UNDO");
      sink.setRoomTintFade(pending.entityId, state.roomTintFade);
      // The flash is a transition cue: absent once the effect is at an end state.
      sink.setTallyFlash(state.tallyFlash > 0 && state.tallyFlash < 1);
    },
    dispose() { pending = null; hide(); meshes.dispose(); },
  };
}
