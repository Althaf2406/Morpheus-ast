// @vitest-environment jsdom
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { beaconAngle, createBeacon } from "../beacon";
import { createGroundRing, groundRingPulse } from "../groundRing";
import { createStrobe, strobeOpacity } from "../strobe";
import { createPatchSweep, sweepHeight, sweepProgress } from "../patchSweep";
import { phaseState } from "../phaseReducer";
import { driftOffset, idleState, IDLE_DRIFT_DELAY_MS, NO_DRIFT, recordInteraction } from "../idleDrift";

describe("beacon", () => {
  it("angle is 0 under reduced motion and for non-finite time", () => {
    expect(beaconAngle(500, true)).toBe(0);
    expect(beaconAngle(Number.NaN, false)).toBe(0);
    expect(beaconAngle(-100, false)).toBe(0);
  });

  it("completes a turn per second", () => {
    expect(beaconAngle(250, false)).toBeCloseTo(Math.PI / 2);
    expect(beaconAngle(1000, false)).toBeCloseTo(0);
  });

  it("creates a hidden mesh, shows it on the roof, and disposes", () => {
    const scene = new THREE.Scene();
    const beacon = createBeacon(scene);
    expect(scene.children).toContain(beacon.mesh);
    expect(beacon.mesh.visible).toBe(false);
    beacon.update(true, { x: 1, y: 2, z: 3 }, 250, false);
    expect(beacon.mesh.visible).toBe(true);
    expect(beacon.mesh.position.x).toBe(1);
    expect(beacon.mesh.position.z).toBe(3);
    expect(beacon.mesh.position.y).toBeGreaterThan(2);
    expect(beacon.mesh.rotation.y).toBeCloseTo(Math.PI / 2);
    beacon.update(true, null, 0, false);
    expect(beacon.mesh.visible).toBe(false);
    beacon.update(false, { x: 0, y: 0, z: 0 }, 0, false);
    expect(beacon.mesh.visible).toBe(false);
    beacon.dispose();
    expect(scene.children).not.toContain(beacon.mesh);
  });
});

describe("groundRing", () => {
  it("is hidden at 0, at 1, and for non-finite progress", () => {
    for (const p of [0, 1, -1, 2, Number.NaN]) {
      expect(groundRingPulse(p)).toMatchObject({ visible: false, opacity: 0 });
    }
  });

  it("expands and fades in between", () => {
    const early = groundRingPulse(0.25);
    const late = groundRingPulse(0.75);
    expect(early.visible).toBe(true);
    expect(late.radius).toBeGreaterThan(early.radius);
    expect(late.opacity).toBeLessThan(early.opacity);
  });

  it("creates, updates, and disposes", () => {
    const scene = new THREE.Scene();
    const ring = createGroundRing(scene);
    expect(ring.mesh.visible).toBe(false);
    ring.update(0.5, { x: 4, z: 5 });
    expect(ring.mesh.visible).toBe(true);
    expect(ring.mesh.position.x).toBe(4);
    expect(ring.mesh.position.z).toBe(5);
    ring.update(0.5, null);
    expect(ring.mesh.visible).toBe(false);
    ring.dispose();
    expect(scene.children).not.toContain(ring.mesh);
  });
});

describe("strobe", () => {
  it("is 0 at both ends and for non-finite progress, peaking at the middle", () => {
    for (const p of [0, 1, -1, 2, Number.NaN]) expect(strobeOpacity(p)).toBe(0);
    expect(strobeOpacity(0.5)).toBeCloseTo(1);
  });

  it("mounts a click-through overlay, updates opacity, and removes it", () => {
    const strobe = createStrobe(document.body);
    expect(document.body.contains(strobe.element)).toBe(true);
    expect(strobe.element.getAttribute("aria-hidden")).toBe("true");
    expect(strobe.element.style.pointerEvents).toBe("none");
    strobe.update(0.5);
    expect(Number(strobe.element.style.opacity)).toBeCloseTo(1);
    strobe.update(1);
    expect(strobe.element.style.opacity).toBe("0");
    strobe.dispose();
    expect(document.body.contains(strobe.element)).toBe(false);
  });
});

describe("patchSweep", () => {
  const order = ["a", "b"];

  it("progress rises across a patch and falls across a rollback", () => {
    const start = sweepProgress(phaseState("patch", 0, order, false), order.length);
    const mid = sweepProgress(phaseState("patch", 900, order, false), order.length);
    const end = sweepProgress(phaseState("patch", 1800, order, false), order.length);
    expect(start).toBe(0);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    expect(end).toBe(1);
    expect(sweepProgress(phaseState("rollback", 0, order, false), order.length)).toBe(1);
    expect(sweepProgress(phaseState("rollback", 1800, order, false), order.length)).toBe(0);
  });

  it("has no height at 0, 1, or non-finite progress", () => {
    for (const p of [0, 1, Number.NaN]) expect(sweepHeight(p, 10)).toBeNull();
    expect(sweepHeight(0.5, 10)).toBe(5);
    expect(sweepHeight(0.5, -4)).toBe(0);
  });

  it("creates, shows mid-sweep, hides at the end, and disposes", () => {
    const scene = new THREE.Scene();
    const sweep = createPatchSweep(scene);
    const pos = { x: 1, z: 2, height: 10 };
    expect(sweep.mesh.visible).toBe(false);
    sweep.update(phaseState("patch", 900, order, false), order.length, pos);
    expect(sweep.mesh.visible).toBe(true);
    expect(sweep.mesh.position.x).toBe(1);
    sweep.update(phaseState("patch", 1800, order, false), order.length, pos);
    expect(sweep.mesh.visible).toBe(false);
    sweep.update(phaseState("patch", 900, order, false), order.length, null);
    expect(sweep.mesh.visible).toBe(false);
    sweep.dispose();
    expect(scene.children).not.toContain(sweep.mesh);
  });
});

describe("idle drift wiring (pure part)", () => {
  it("is off before the delay, on after it, and reset by interaction", () => {
    const state = idleState(0);
    expect(driftOffset(state, IDLE_DRIFT_DELAY_MS - 1, false)).toBe(NO_DRIFT);
    expect(driftOffset(state, IDLE_DRIFT_DELAY_MS + 1000, false).azimuth).toBeGreaterThan(0);
    const touched = recordInteraction(state, IDLE_DRIFT_DELAY_MS + 1000);
    expect(driftOffset(touched, IDLE_DRIFT_DELAY_MS + 1500, false)).toBe(NO_DRIFT);
  });

  it("is always off under reduced motion", () => {
    expect(driftOffset(idleState(0), IDLE_DRIFT_DELAY_MS * 10, true)).toBe(NO_DRIFT);
  });
});
