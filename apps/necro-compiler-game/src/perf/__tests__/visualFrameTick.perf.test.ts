/**
 * Perf test: one Frame_Loop tick with Cast_VFX, Name_Labels and Room_Tint active on the
 * Large_Layout. CPU only (no render call).
 *
 * **Feature: necro-visual-world, Perf: one Frame_Loop tick stays within 18 ms**
 * **Validates: Requirements 15.12**
 */
import * as THREE from "three";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DungeonLayout } from "../../adapter.ts";
import type { EntityVisualState } from "../../entities/entityTransition.ts";
import { createCastVfxLayer, type CastVfxLayer, type CastVfxSink } from "../../components/dungeon/castVfxLayer.ts";
import { createEntityDriver, type EntityDriver } from "../../components/dungeon/entityDriver.ts";
import { isLabelVisible } from "../../components/dungeon/nameLabels.ts";
import type { FindingCategoryTag } from "../../components/dungeon/roomTint.ts";
import { computeRoomTints, tintedStone } from "../../components/dungeon/roomTinting.ts";
import { buildPerfScene, type PerfScene } from "../buildPerfScene.ts";
import { largeLayout } from "../largeLayout.ts";
import { medianOfFive } from "../measure.ts";
// --- Budget: necro-visual-polish's 16 ms plus 2 ms for the added pure lookups ---
const BUDGET_MS = 18;
const FRAME_SECONDS = 1 / 60;
const STONE_BASE = 0x2a2226;
const TAGS: readonly FindingCategoryTag[] = ["uncaught", "unused-var", "loose-eq", "empty-catch", "var"];
// --- Fixture: the Large_Layout with a finding category on every entity ---
const taggedLayout: DungeonLayout = {
  ...largeLayout,
  rooms: largeLayout.rooms.map((room, roomIndex) => ({
    ...room,
    entities: room.entities.map((entity, i) => ({ ...entity, categoryTag: TAGS[(roomIndex + i) % TAGS.length] })),
  })),
};
const allEntities = taggedLayout.rooms.flatMap((room) => room.entities);
const noopSink: CastVfxSink = { setDissolve() {}, setRoomTintFade() {}, setTallyFlash() {} };
let perfScene: PerfScene;
let driver: EntityDriver;
let vfx: CastVfxLayer;
beforeAll(() => {
  perfScene = buildPerfScene(taggedLayout);
  const states: ReadonlyMap<string, EntityVisualState> = new Map();
  driver = createEntityDriver(perfScene.batches, () => states, false);
  const target = allEntities[0];
  const room = taggedLayout.rooms.find((r) => r.entities.includes(target));
  const origin = perfScene.positions.get(room?.id ?? "") ?? new THREE.Vector3();
  vfx = createCastVfxLayer({
    scene: perfScene.scene,
    reducedMotion: false,
    locate: () => ({ position: origin, radius: 1 }),
    sink: noopSink,
  });
  vfx.setPending({ kind: "CAST", entityId: target.entityId });
});
afterAll(() => {
  vfx.dispose();
  perfScene.dispose();
});
// --- One tick: base tick, VFX, label visibility rule for every entity, tint for every room ---
const states: ReadonlyMap<string, EntityVisualState> = new Map();
let clock = 0;
let sink = 0;
function tickOnce(): void {
  clock += FRAME_SECONDS;
  driver.tick(clock);
  perfScene.torches.tick?.(clock);
  perfScene.embers.tick(clock);
  vfx.tick(clock);
  for (const entity of allEntities) {
    if (isLabelVisible(entity.entityId === allEntities[1].entityId, false, entity.type === "POLTERGEIST_DEMON_BOSS")) sink += 1;
  }
  const tints = computeRoomTints(taggedLayout.rooms, states);
  for (const tint of tints.values()) sink += tintedStone(STONE_BASE, tint).r;
}
describe("Frame_Loop tick with VFX, labels and tint on Large_Layout", () => {
  it("runs one tick within the 18 ms budget", () => {
    expect(taggedLayout.rooms).toHaveLength(300);
    expect(allEntities.length).toBeGreaterThan(0);
    const median = medianOfFive(tickOnce);
    expect(sink).toBeGreaterThan(0);
    expect(median).toBeLessThanOrEqual(BUDGET_MS);
  });
});
