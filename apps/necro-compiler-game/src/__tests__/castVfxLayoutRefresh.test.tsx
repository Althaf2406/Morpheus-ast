// @vitest-environment jsdom
/**
 * Real adapter, real sample repository: a cast's monster stays in the scene for its whole effect,
 * and the layout is rebuilt exactly once, after the effect. An undo rebuilds first, then reforms.
 * The scene side is the real batches, entity driver, Cast_VFX sink, layer and player, driven in
 * the render loop's order at 5 fps; only WebGL drawing is left out.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { useCallback, useState } from "react";
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { createNecroAdapter, type DungeonLayout, type NecroCompilerAdapter } from "../adapter.ts";
import { VFX_PHASES } from "../components/dungeon/castVfx.ts";
import { createCastVfxLayer } from "../components/dungeon/castVfxLayer.ts";
import { createCastVfxPlayer, type CastVfxPlayer } from "../components/dungeon/castVfxPlayer.ts";
import { ROOM_SCALE } from "../components/dungeon/DungeonRooms.tsx";
import { createEntityDriver } from "../components/dungeon/entityDriver.ts";
import { buildMonsterBatches, type MonsterBatch } from "../components/dungeon/entityMeshes.ts";
import { locateInstance } from "../components/dungeon/monsterPicker.ts";
import { createMonsterVfxSink } from "../components/dungeon/monsterVfxSink.ts";
import { useVfxJobs } from "../components/dungeon/useVfxJobs.ts";
import { useLayoutRefresh } from "../engine/useLayoutRefresh.ts";
import { placeRoomEntities } from "../entities/entityPlacement.ts";
import type { EntityVisualState } from "../entities/entityTransition.ts";
import { computeForceLayout } from "../layout/forceLayout.ts";
import { useSpellGame } from "../spells/useSpellGame.ts";
vi.mock("../audio", () => ({
  getAudioEngine: () => ({ playSelect() {}, playCast() {}, playPurify() {}, playUndo() {}, playDenied() {} }),
}));
const FRAME_S = 0.2; // 5 fps
/** The game side of Dungeon.tsx: spell state, VFX jobs, one player, the layout refresh. */
function useGame(adapter: NecroCompilerAdapter, initial: DungeonLayout, onRefresh: () => void) {
  const [layout, setRaw] = useState(initial);
  const setLayout = useCallback((next: DungeonLayout) => { onRefresh(); setRaw(next); }, [onRefresh]);
  const game = useSpellGame(layout, adapter);
  const jobs = useVfxJobs(game.state.history);
  const [player] = useState(createCastVfxPlayer);
  useLayoutRefresh(adapter, setLayout, jobs, player);
  return { layout, game, player };
}
/** The scene side of EntityLayer + CastVfxBridge for one layout. */
function buildScene(layout: DungeonLayout, player: CastVfxPlayer, states: () => ReadonlyMap<string, EntityVisualState>) {
  const positions = computeForceLayout(layout.rooms, layout.corridors).positions;
  const placed = layout.rooms.flatMap((room) => {
    const origin = positions.get(room.id);
    return origin === undefined ? [] : placeRoomEntities(room.entities, origin, ROOM_SCALE[room.size], room.size === "BOSS");
  });
  const batches = buildMonsterBatches(placed);
  const driver = createEntityDriver(batches, states, false, (id) => player.ownerOf(id));
  const monsters = createMonsterVfxSink(batches);
  const layer = createCastVfxLayer({
    scene: new THREE.Scene(), reducedMotion: false, locate: (id) => locateInstance(batches, id),
    sink: { ...monsters, setRoomTintFade() {}, setTallyFlash() {} },
  });
  player.attach(layer);
  driver.sync(0);
  const frame = (t: number) => {
    driver.tick(t);
    player.tick(t, layer, (id) => locateInstance(batches, id) !== null);
  };
  return { layout, batches, frame, dispose: () => { player.detach(); layer.dispose(); } };
}
/** Scale relative to the alive layout transform, and the dissolve value; null when not in the batches. */
function inspect(batches: readonly MonsterBatch[], entityId: string): { scale: number; dissolve: number; purify: number } | null {
  for (const batch of batches) {
    const i = batch.ids.indexOf(entityId);
    if (i < 0) continue;
    const now = new THREE.Matrix4();
    batch.mesh.getMatrixAt(i, now);
    const scale = new THREE.Vector3().setFromMatrixScale(now).x / new THREE.Vector3().setFromMatrixScale(batch.baseMatrices[i]).x;
    const values = batch.stateAttr.array as Float32Array;
    return { scale, dissolve: values[i * 2], purify: values[i * 2 + 1] };
  }
  return null;
}
describe("Cast_VFX and the layout refresh, real adapter", () => {
  it("keeps the routeRequest demon through its effect, then refreshes once and drops it; undo rebuilds then reforms", async () => {
    const adapter = createNecroAdapter();
    const initial = await adapter.loadSampleRepository();
    let refreshes = 0;
    const onRefresh = () => { refreshes += 1; };
    const { result } = renderHook(() => useGame(adapter, initial, onRefresh));
    const room = initial.rooms.find((r) => r.functionName === "routeRequest");
    const demon = room?.entities.find((e) => e.type.startsWith("POLTERGEIST") && e.suggestedSpell !== null);
    if (room === undefined || demon === undefined) throw new Error("sample has no castable routeRequest demon");
    const id = demon.entityId;
    let scene = buildScene(result.current.layout, result.current.player, () => result.current.game.state.states);
    let t = 10;
    const step = () => {
      act(() => scene.frame(t));
      t += FRAME_S;
      // EntityLayer rebuilds its batches when the layout changes.
      if (scene.layout !== result.current.layout) {
        scene.dispose();
        scene = buildScene(result.current.layout, result.current.player, () => result.current.game.state.states);
      }
    };
    step();
    act(() => result.current.game.select(id));
    await act(async () => { result.current.game.cast(); });
    // The in-memory cast resolves with no frame in between: pending is gone before the effect's first tick.
    await waitFor(() => expect(result.current.game.state.history).toHaveLength(1));
    expect(result.current.game.state.pending).toBeNull();
    expect(result.current.game.state.states.get(id)).toBe("PURIFIED");
    // Frames at 0, 200, ..., 1200ms of the effect. The dissolve phase ends at 1150ms (VFX_PHASES).
    for (let ms = 0; ms <= 1200; ms += FRAME_S * 1000) {
      step();
      const seen = inspect(scene.batches, id);
      expect(seen).not.toBeNull();
      expect(seen!.scale).toBeGreaterThanOrEqual(1 - 1e-6);
      if (ms < VFX_PHASES.dissolve[1]) expect(seen!.dissolve).toBeLessThan(1);
      if (ms < VFX_PHASES.dissolve[0]) expect(seen!.dissolve).toBe(0);
      expect(seen!.purify).toBe(0);
      expect(refreshes).toBe(0);
    }
    for (let i = 0; i < 3; i++) step(); // the effect ends at 1.4s, the refresh follows
    expect(refreshes).toBe(1);
    expect(inspect(scene.batches, id)).toBeNull();
    const after = result.current.layout.rooms.find((r) => r.id === room.id);
    expect(after?.entities.some((e) => e.entityId === id)).toBe(false);
    // Every room keeps its id and size, so its position is the same after the rebuild.
    const before = computeForceLayout(initial.rooms, initial.corridors).positions;
    const rebuilt = computeForceLayout(result.current.layout.rooms, result.current.layout.corridors).positions;
    expect([...rebuilt.keys()]).toEqual([...before.keys()]);
    for (const [roomId, position] of before) expect(rebuilt.get(roomId)?.toArray()).toEqual(position.toArray());
    for (let i = 0; i < 10; i++) step();
    expect(refreshes).toBe(1);
    // Undo: the layout is rebuilt first so the demon exists again, then it reforms through the effect.
    await act(async () => { result.current.game.undo(); });
    await waitFor(() => expect(result.current.game.state.history[0]?.undone).toBe(true));
    expect(refreshes).toBe(2);
    step();
    const reforming = inspect(scene.batches, id);
    expect(reforming).not.toBeNull();
    expect(reforming!.dissolve).toBe(1); // hidden at the start of the reverse timeline
    for (let i = 0; i < 9; i++) step();
    expect(inspect(scene.batches, id)).toEqual({ scale: expect.closeTo(1, 5), dissolve: 0, purify: 0 });
    expect(refreshes).toBe(2);
  });
});
