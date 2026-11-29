/**
 * Cast_VFX layer: pooled meshes, visible phases, end states, shake and reduced motion.
 */
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { CAST_VFX_DURATION_MS } from "../castVfx.ts";
import { createCastVfxLayer, type CastVfxSink } from "../castVfxLayer.ts";
interface Recorded {
  dissolve: number;
  scale: number;
  shakes: [number, number][];
}
function setup(reducedMotion = false) {
  const scene = new THREE.Scene();
  const rec: Recorded = { dissolve: -1, scale: 1, shakes: [] };
  const sink: CastVfxSink = {
    setDissolve: (id, v) => { if (id !== null) rec.dissolve = v; },
    setScale: (id, f) => { rec.scale = id === null ? 1 : f; },
    setRoomTintFade() {},
    setTallyFlash() {},
  };
  const layer = createCastVfxLayer({
    scene, reducedMotion, sink,
    locate: () => ({ position: new THREE.Vector3(0, 1, 0), radius: 1 }),
    shake: (dx, dy) => rec.shakes.push([dx, dy]),
  });
  const visibleCount = () => scene.children.filter((o) => o.visible).length;
  const at = (ms: number) => layer.tick(ms / 1000);
  return { scene, rec, layer, visibleCount, at };
}
describe("Cast_VFX layer", () => {
  it("adds a fixed pool of objects once and removes them on dispose", () => {
    const { scene, layer, at } = setup();
    const pooled = scene.children.length;
    for (const kind of ["CAST", "UNDO", "CAST"] as const) {
      layer.setPending({ kind, entityId: "e" }, 0);
      for (let ms = 0; ms <= CAST_VFX_DURATION_MS; ms += 50) at(ms);
    }
    expect(scene.children.length).toBe(pooled);
    expect(pooled).toBeLessThanOrEqual(6);
    layer.dispose();
    expect(scene.children.length).toBe(0);
  });
  it("swells during anticipation, shows beam then burst, and ends dissolved with nothing drawn", () => {
    const { rec, layer, visibleCount, at } = setup();
    layer.setPending({ kind: "CAST", entityId: "e" }, 0);
    at(150);
    expect(rec.scale).toBeCloseTo(1.15);
    at(300);
    expect(visibleCount()).toBeGreaterThanOrEqual(2); // beam core and halo
    at(600);
    expect(visibleCount()).toBeGreaterThanOrEqual(3); // particles, column, floor flash
    at(CAST_VFX_DURATION_MS);
    expect(rec.dissolve).toBe(1);
    expect(visibleCount()).toBe(0);
  });
  it("undo ends with the monster reformed at normal size", () => {
    const { rec, layer, visibleCount, at } = setup();
    layer.setPending({ kind: "UNDO", entityId: "e" }, 0);
    at(500);
    expect(rec.dissolve).toBeGreaterThan(0);
    at(CAST_VFX_DURATION_MS);
    expect(rec.dissolve).toBe(0);
    expect(rec.scale).toBe(1);
    expect(visibleCount()).toBe(0);
  });
  it("shakes at most 2px, and never under reduced motion", () => {
    const moving = setup();
    moving.layer.setPending({ kind: "CAST", entityId: "e" }, 0);
    for (let ms = 0; ms <= CAST_VFX_DURATION_MS; ms += 10) moving.at(ms);
    expect(moving.rec.shakes.some(([x, y]) => x !== 0 || y !== 0)).toBe(true);
    expect(moving.rec.shakes.every(([x, y]) => Math.abs(x) <= 2 && Math.abs(y) <= 2)).toBe(true);
    const still = setup(true);
    still.layer.setPending({ kind: "CAST", entityId: "e" }, 0);
    still.at(500);
    expect(still.rec.shakes.every(([x, y]) => x === 0 && y === 0)).toBe(true);
    expect(still.rec.dissolve).toBe(1);
    expect(still.visibleCount()).toBe(0);
  });
});
