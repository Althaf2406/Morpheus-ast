/**
 * Property-based test for selection dimming.
 *
 * **Feature: necro-visual-world, Property 12: Selecting a monster dims every other monster, and only those**
 * **Validates: Requirements 9.2, 9.3**
 */
import * as fc from "fast-check";
import * as THREE from "three";
import { describe, it, expect } from "vitest";
import { dimOthers } from "../entityDriver.ts";
import type { MonsterBatch } from "../entityMeshes.ts";

/** Minimal batch exposing only what dimOthers reads: ids and an aIntensity attribute. */
function makeBatch(ids: readonly string[], intensities: readonly number[]): MonsterBatch {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("aIntensity", new THREE.InstancedBufferAttribute(Float32Array.from(intensities), 1));
  return { ids, mesh: { geometry } } as unknown as MonsterBatch;
}

const intensity = fc.double({ min: 0.1, max: 2, noNaN: true }).map(Math.fround);
const batchesArb = fc
  .array(fc.array(intensity, { minLength: 1, maxLength: 8 }), { minLength: 1, maxLength: 4 })
  .map((groups) => {
    let n = 0;
    return groups.map((g) => ({ ids: g.map(() => `e${n++}`), full: g }));
  });

const read = (b: MonsterBatch): Float32Array =>
  b.mesh.geometry.getAttribute("aIntensity").array as Float32Array;

describe("Property 12: selecting a monster dims every other monster, and only those", () => {
  it("dims others, keeps the selected at full, and restores on clear", () => {
    fc.assert(
      fc.property(batchesArb, fc.nat(), (groups, pick) => {
        const batches = groups.map((g) => makeBatch(g.ids, g.full));
        const all = groups.flatMap((g) => g.ids);
        const selected = all[pick % all.length];

        dimOthers(batches, selected);
        batches.forEach((b, bi) =>
          b.ids.forEach((id, i) => {
            const full = groups[bi].full[i];
            if (id === selected) expect(read(b)[i]).toBe(full);
            else expect(read(b)[i]).toBeLessThan(full);
          }),
        );

        dimOthers(batches, null);
        batches.forEach((b, bi) =>
          b.ids.forEach((_, i) => expect(read(b)[i]).toBe(groups[bi].full[i])),
        );
      }),
      { numRuns: 100 },
    );
  });

  it("re-selecting a different monster still measures against full values", () => {
    fc.assert(
      fc.property(batchesArb, fc.nat(), fc.nat(), (groups, a, b) => {
        const batches = groups.map((g) => makeBatch(g.ids, g.full));
        const all = groups.flatMap((g) => g.ids);
        dimOthers(batches, all[a % all.length]);
        const second = all[b % all.length];
        dimOthers(batches, second);
        batches.forEach((bt, bi) =>
          bt.ids.forEach((id, i) => {
            const full = groups[bi].full[i];
            if (id === second) expect(read(bt)[i]).toBe(full);
            else expect(read(bt)[i]).toBeLessThan(full);
          }),
        );
      }),
      { numRuns: 100 },
    );
  });
});
