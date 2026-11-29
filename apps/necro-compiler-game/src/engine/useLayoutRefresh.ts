import { useLayoutEffect, useRef } from "react";
import type { DungeonLayout, NecroCompilerAdapter } from "../adapter.ts";
import type { CastVfxPlayer, VfxJob } from "../components/dungeon/castVfxPlayer.ts";
/**
 * Rebuilds the layout once after each batch of spells, never while an effect needs the old one:
 * a cast's monster stays in the scene until its effect has finished, and an undo rebuilds first so
 * its monster exists again for the reform effect. With no scene attached the rebuild is immediate.
 */
export function useLayoutRefresh(
  adapter: NecroCompilerAdapter,
  setLayout: (layout: DungeonLayout) => void,
  jobs: readonly VfxJob[],
  player: CastVfxPlayer
): void {
  const handled = useRef(-1);
  const dirty = useRef(false);
  const flush = useRef(() => {});
  flush.current = () => {
    if (!dirty.current || !player.readyForLayout()) return;
    dirty.current = false;
    setLayout(adapter.buildDungeonLayout());
  };
  useLayoutEffect(() => player.subscribe(() => flush.current()), [player]);
  // A layout effect: the player owns the monster before the next animation frame can draw it purified.
  useLayoutEffect(() => {
    player.sync(jobs);
    const latest = jobs.length === 0 ? undefined : jobs[jobs.length - 1];
    if (latest === undefined || latest.id <= handled.current) return;
    handled.current = latest.id;
    dirty.current = true;
    flush.current();
  }, [player, jobs]);
}
