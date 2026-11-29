/**
 * Cast_VFX is event-driven: a spell that resolves between two frames still plays in full.
 */
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { initialSpellState, spellReducer, type SpellAction, type SpellState } from "../../../spells/spellState.ts";
import { CAST_VFX_DURATION_MS } from "../castVfx.ts";
import { createCastVfxLayer, type CastVfxSink } from "../castVfxLayer.ts";
import { createCastVfxPlayer } from "../castVfxPlayer.ts";
import { syncJobs } from "../useVfxJobs.ts";
const OUTCOME = { mutationId: "m", filePath: "f.ts", splicesApplied: 1 };
const run = (actions: readonly SpellAction[]): SpellState => actions.reduce(spellReducer, initialSpellState);
const CAST: readonly SpellAction[] = [
  { type: "CAST_START", entityId: "e" },
  { type: "CAST_SUCCESS", entityId: "e", title: "t", outcome: OUTCOME },
];
function harness() {
  const scene = new THREE.Scene();
  const shown = { dissolve: 0, scale: 1 };
  const sink: CastVfxSink = {
    setDissolve: (id, v) => { if (id !== null) shown.dissolve = v; },
    setScale: (id, f) => { shown.scale = id === null ? 1 : f; },
    setRoomTintFade() {},
    setTallyFlash() {},
  };
  const layer = createCastVfxLayer({
    scene, reducedMotion: false, sink,
    locate: () => ({ position: new THREE.Vector3(0, 1, 0), radius: 1 }),
  });
  const player = createCastVfxPlayer();
  player.attach(layer);
  /** One frame: the entity driver writes the settled state first, then the effect layer runs last. */
  const frame = (ms: number, driverDissolve: number) => {
    shown.dissolve = driverDissolve;
    player.tick(ms / 1000, layer, () => true);
    return { dissolve: shown.dissolve, scale: shown.scale, visible: scene.children.filter((o) => o.visible).length };
  };
  return { player, frame };
}
describe("Cast_VFX player", () => {
  it("plays every phase in order at 5 fps although pending cleared within one tick", () => {
    const state = run(CAST);
    expect(state.pending).toBeNull(); // the transient pending state is gone before any frame
    const { player, frame } = harness();
    player.sync(syncJobs([], state.history));
    const first: Record<string, number> = {};
    for (let ms = 0; ms <= CAST_VFX_DURATION_MS + 400; ms += 200) {
      const f = frame(ms, 1); // the driver already shows PURIFIED: dissolved
      const seen = {
        swell: f.scale > 1, beam: f.visible >= 2, burst: f.visible >= 3, dissolving: f.dissolve > 0,
        gone: f.dissolve >= 1,
      };
      for (const [name, on] of Object.entries(seen)) if (on && first[name] === undefined) first[name] = ms;
      if (ms < 450) expect(f.dissolve).toBe(0); // monster stays rendered until the dissolve phase
    }
    expect(Object.keys(first).sort()).toEqual(["beam", "burst", "dissolving", "gone", "swell"]);
    expect(first.swell).toBeLessThanOrEqual(first.beam);
    expect(first.beam).toBeLessThanOrEqual(first.burst);
    expect(first.burst).toBeLessThanOrEqual(first.dissolving);
    expect(first.dissolving).toBeLessThan(first.gone);
    expect(first.gone).toBeGreaterThanOrEqual(1150 - 200 + 1);
  });
  it("starts at the first tick that sees the job and lasts the same real time at 60 fps", () => {
    const { player, frame } = harness();
    player.sync(syncJobs([], run(CAST).history));
    let hidden = 0;
    for (let ms = 5000; ms <= 5000 + CAST_VFX_DURATION_MS; ms += 16) {
      if (frame(ms, 1).dissolve >= 1 && ms - 5000 < 1100) hidden++;
    }
    expect(hidden).toBe(0);
  });
  it("plays an undo as its own job after the cast, and each job only once", () => {
    const state = run([...CAST, { type: "UNDO_START" }, { type: "UNDO_SUCCESS" }]);
    const jobs = syncJobs([], state.history);
    expect(jobs.map((j) => j.kind)).toEqual(["CAST", "UNDO"]);
    expect(syncJobs(jobs, state.history)).toBe(jobs);
    const { player, frame } = harness();
    player.sync(jobs);
    const dissolves: number[] = [];
    for (let ms = 0; ms <= 2 * CAST_VFX_DURATION_MS + 600; ms += 200) dissolves.push(frame(ms, 0).dissolve);
    const peak = dissolves.indexOf(1);
    expect(peak).toBeGreaterThan(0);
    expect(dissolves.slice(peak).some((v) => v < 1 && v > 0)).toBe(true); // the monster reforms
    expect(dissolves[dissolves.length - 1]).toBe(0);
  });
});
