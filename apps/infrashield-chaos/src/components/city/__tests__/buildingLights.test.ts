import { describe, expect, it } from "vitest";
import { LIGHT_AFFECTED, LIGHT_HEALTHY, LIGHT_TARGET } from "../buildingLights.ts";
import type { LightState } from "../buildingLights.ts";
import { PHASE_DURATION_MS } from "../phaseReducer.ts";
import { buildFaultAnimation } from "../useFaultAnimation.ts";
import { makeFixtureCity } from "./fixtureCity.ts";
import type { FixtureCity } from "./fixtureCity.ts";
// --- Helpers ---
const AFFECTED = 4;
function stateOf(city: FixtureCity, id: string): LightState {
  return city.lights.states()[city.nodes.findIndex((n) => n.id === id)];
}
function build(city: FixtureCity, phase: "fault" | "patch" | "rollback", reducedMotion: boolean) {
  return buildFaultAnimation({
    nodes: city.nodes, edges: [], positions: city.positions, scene: city.scene,
    reducedMotion, phase, targetId: "target", affectedOrder: city.order,
  });
}
const msToSeconds = (ms: number): number => ms / 1000;
// --- Tests ---
describe("building lights driven by phaseState", () => {
  it("starts healthy, then cuts the target and turns affected buildings yellow in reveal order", () => {
    const city = makeFixtureCity(AFFECTED);
    const handle = build(city, "fault", false);
    handle.animateTick(0);
    expect(city.lights.states().every((s) => s === LIGHT_HEALTHY)).toBe(true);
    const seen: number[] = [];
    const total = PHASE_DURATION_MS.fault;
    for (let ms = 0; ms <= total; ms += 45) {
      handle.animateTick(msToSeconds(ms));
      expect(stateOf(city, "target")).toBe(ms === 0 ? LIGHT_HEALTHY : LIGHT_TARGET);
      const steady = city.order.filter((id) => handle.revealedAffectedIds().has(id));
      steady.forEach((id) => expect(stateOf(city, id)).toBe(LIGHT_AFFECTED));
      expect(steady).toEqual(city.order.slice(0, steady.length)); // revealed strictly in order
      seen.push(steady.length);
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(stateOf(city, "ok-0")).toBe(LIGHT_HEALTHY);
    expect(stateOf(city, "ok-1")).toBe(LIGHT_HEALTHY);
    handle.dispose();
    city.layer.dispose();
  });
  it("jumps to the end state on the first tick under reduced motion", () => {
    const city = makeFixtureCity(AFFECTED);
    const handle = build(city, "fault", true);
    handle.animateTick(0);
    expect(stateOf(city, "target")).toBe(LIGHT_TARGET);
    city.order.forEach((id) => expect(stateOf(city, id)).toBe(LIGHT_AFFECTED));
    handle.dispose();
    city.layer.dispose();
  });
  it("relights affected buildings to sodium one by one during patch, following litAffectedIds", () => {
    const city = makeFixtureCity(AFFECTED);
    const handle = build(city, "patch", false);
    let previousAffected = AFFECTED;
    for (let ms = 0; ms <= PHASE_DURATION_MS.patch; ms += 30) {
      handle.animateTick(msToSeconds(ms));
      const lit = city.order.filter((id) => handle.revealedAffectedIds().has(id));
      city.order.forEach((id) => expect(stateOf(city, id)).toBe(lit.includes(id) ? LIGHT_AFFECTED : LIGHT_HEALTHY));
      expect(lit.length).toBeLessThanOrEqual(previousAffected);
      previousAffected = lit.length;
    }
    expect(previousAffected).toBe(0);
    expect(stateOf(city, "target")).toBe(LIGHT_HEALTHY);
    handle.dispose();
    city.layer.dispose();
  });
  it("restores sodium windows on dispose", () => {
    const city = makeFixtureCity(AFFECTED);
    const handle = build(city, "fault", true);
    handle.animateTick(0);
    handle.dispose();
    expect(city.lights.states().every((s) => s === LIGHT_HEALTHY)).toBe(true);
    city.layer.dispose();
    expect(city.scene.children).toHaveLength(0);
  });
});
