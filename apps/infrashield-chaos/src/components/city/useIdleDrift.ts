import { useEffect } from "react";
import * as THREE from "three";
import type { CityView, Tick } from "../../hooks/useCityRenderer.ts";
import { driftOffset, idleState, recordInteraction } from "./idleDrift.ts";
import type { IdleState } from "./idleDrift.ts";
// --- Constants ---
const TICK_ID = "idle-drift";
const INTERACTION_EVENTS = ["pointerdown", "pointermove", "wheel", "touchstart", "keydown"] as const;
const UP = new THREE.Vector3(0, 1, 0);
const scratch = new THREE.Vector3();
interface Options {
  readonly canvas: HTMLCanvasElement | null;
  readonly view: CityView | null;
  readonly registerTick: (id: string, tick: Tick | null) => void;
  readonly reducedMotion: boolean;
}
/**
 * Slowly orbits the camera about the orbit target once the user has been idle for 10 s.
 * Interaction resets the timer (and so stops the drift); Reduced_Motion disables it.
 * Runs in the shared Render_Loop; time comes from the loop clock.
 */
export function useIdleDrift({ canvas, view, registerTick, reducedMotion }: Options): void {
  useEffect(() => {
    if (canvas == null || view == null || reducedMotion) return;
    let state: IdleState | null = null;
    let touched = false;
    let applied = 0;
    const onInteract = (): void => { touched = true; };
    INTERACTION_EVENTS.forEach((name) => canvas.addEventListener(name, onInteract, { passive: true }));
    registerTick(TICK_ID, (elapsed) => {
      const nowMs = elapsed * 1000;
      if (state === null || touched) {
        state = state === null ? idleState(nowMs) : recordInteraction(state, nowMs);
        touched = false;
      }
      const azimuth = driftOffset(state, nowMs, reducedMotion).azimuth;
      const delta = azimuth - applied;
      applied = azimuth;
      if (delta <= 0) return;
      scratch.copy(view.camera.position).sub(view.target).applyAxisAngle(UP, delta);
      view.camera.position.copy(view.target).add(scratch);
    });
    return () => {
      registerTick(TICK_ID, null);
      INTERACTION_EVENTS.forEach((name) => canvas.removeEventListener(name, onInteract));
    };
  }, [canvas, view, registerTick, reducedMotion]);
}
