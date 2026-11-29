/**
 * While a Cast_VFX job owns a monster, the entity driver keeps it at its alive transform and only
 * the effect's dissolve controls its visibility. The purified (or alive) state applies once the job ends.
 */
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { PlacedEntity } from "../../../entities/entityPlacement.ts";
import type { EntityVisualState } from "../../../entities/entityTransition.ts";
import { CAST_VFX_DURATION_MS } from "../castVfx.ts";
import { createCastVfxLayer } from "../castVfxLayer.ts";
import { createCastVfxPlayer, type VfxJob } from "../castVfxPlayer.ts";
import { createEntityDriver } from "../entityDriver.ts";
import { buildMonsterBatches } from "../entityMeshes.ts";
import { locateInstance } from "../monsterPicker.ts";
import { createMonsterVfxSink } from "../monsterVfxSink.ts";
const ENTITY: PlacedEntity = {
  entityId: "e", type: "ZOMBIE_VARIABLE", severity: "HIGH", x: 2, y: 1, z: -3, radius: 0.8, intensity: 1, seed: 0.3,
};
const FRAME_MS = 200; // 5 fps
function scene(state: EntityVisualState, jobs: readonly VfxJob[], locatable = true) {
  const [batch] = buildMonsterBatches([ENTITY]);
  const states = new Map<string, EntityVisualState>([["e", "ALIVE"]]);
  const player = createCastVfxPlayer();
  const driver = createEntityDriver([batch], () => states, false, (id) => player.ownerOf(id));
  driver.sync(0); // the monster was on screen, alive (or gone for an undo), before the spell
  if (state === "ALIVE") { states.set("e", "PURIFIED"); driver.sync(0); }
  // The spell resolves within one tick: the state is final before the first frame of the effect.
  states.set("e", state);
  const monsters = createMonsterVfxSink([batch]);
  const layer = createCastVfxLayer({
    scene: new THREE.Scene(), reducedMotion: false, locate: (id) => locateInstance([batch], id),
    sink: { ...monsters, setRoomTintFade() {}, setTallyFlash() {} },
  });
  player.attach(layer);
  player.sync(jobs);
  const base = batch.baseMatrices[0];
  const baseScale = new THREE.Vector3().setFromMatrixScale(base).x;
  /** One frame in the render loop's order: the entity driver, then the effect. */
  const frame = (ms: number) => {
    driver.tick(ms / 1000);
    player.tick(ms / 1000, layer, (id) => locatable && locateInstance([batch], id) !== null);
    const matrix = new THREE.Matrix4();
    batch.mesh.getMatrixAt(0, matrix);
    const values = batch.stateAttr.array as Float32Array;
    const [dissolve, purify] = [values[0], values[1]];
    return {
      scale: new THREE.Vector3().setFromMatrixScale(matrix).x / baseScale,
      position: new THREE.Vector3().setFromMatrixPosition(matrix),
      dissolve,
      // The vertex shader drops an instance with either value at 1.
      hidden: dissolve >= 1 || purify >= 1,
    };
  };
  return { base, frame, collapse: () => batch.mesh.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0)) };
}
const CAST: readonly VfxJob[] = [{ id: 0, kind: "CAST", entityId: "e" }];
const UNDO: readonly VfxJob[] = [{ id: 0, kind: "UNDO", entityId: "e" }];
describe("Cast_VFX ownership of the monster", () => {
  it("CAST at 5 fps: full-size and undissolved at 200ms, hidden once the job ends", () => {
    const { frame, base } = scene("PURIFIED", CAST);
    expect(frame(0).hidden).toBe(false);
    const at200 = frame(FRAME_MS);
    expect(at200.scale).toBeGreaterThanOrEqual(1);
    expect(at200.dissolve).toBeLessThan(0.05);
    expect(at200.hidden).toBe(false);
    expect(at200.position.toArray()).toEqual(new THREE.Vector3().setFromMatrixPosition(base).toArray());
    for (let ms = 2 * FRAME_MS; ms < 450; ms += FRAME_MS) expect(frame(ms).hidden).toBe(false);
    let ms = 2 * FRAME_MS;
    for (; ms <= CAST_VFX_DURATION_MS; ms += FRAME_MS) frame(ms);
    frame(ms); // the job ended on the previous frame: the driver applies PURIFIED
    const after = frame(ms + FRAME_MS);
    expect(after.hidden).toBe(true);
    expect(after.scale).toBeCloseTo(1); // the swell is undone
  });
  it("swells from the layout transform even when the instance matrix was collapsed", () => {
    const { frame, collapse } = scene("PURIFIED", CAST);
    collapse();
    expect(frame(0).scale).toBeCloseTo(1, 5);
    expect(frame(FRAME_MS).scale).toBeGreaterThanOrEqual(1);
  });
  it("UNDO: stays hidden until the reform phase, then is alive after the job", () => {
    const { frame } = scene("ALIVE", UNDO);
    expect(frame(0).hidden).toBe(true);
    // Reversed timeline: the dissolve phase (450..1150ms on CAST) runs 250..950ms on UNDO.
    expect(frame(FRAME_MS).hidden).toBe(true);
    let ms = 2 * FRAME_MS;
    let reformed = false;
    for (; ms <= CAST_VFX_DURATION_MS; ms += FRAME_MS) {
      const f = frame(ms);
      if (!f.hidden) reformed = true;
      if (ms >= 1000) expect(f.hidden).toBe(false);
    }
    expect(reformed).toBe(true);
    frame(ms);
    const after = frame(ms + FRAME_MS);
    expect(after.hidden).toBe(false);
    expect(after.dissolve).toBe(0);
  });
  it("holds the pre-effect pose while a job waits to start", () => {
    // The undo job cannot start yet (its monster is not locatable): the driver must not revive it.
    const undo = scene("ALIVE", UNDO, false);
    for (let ms = 0; ms <= 1000; ms += FRAME_MS) expect(undo.frame(ms).hidden).toBe(true);
    const cast = scene("PURIFIED", CAST, false);
    for (let ms = 0; ms <= 1000; ms += FRAME_MS) expect(cast.frame(ms)).toMatchObject({ hidden: false, dissolve: 0 });
  });
});
