import { useEffect, useRef } from "react";
import type { DungeonLayout, NecroCompilerAdapter } from "../adapter.ts";
import { CAST_VFX_DURATION_MS } from "../components/dungeon/castVfx.ts";
import { VFX_LOCATE_WAIT_MS, type VfxJob } from "../components/dungeon/castVfxPlayer.ts";
/** A cast's layout refresh waits for its effect to end, even when the effect starts a few frames late. */
const CAST_REFRESH_MS = CAST_VFX_DURATION_MS + VFX_LOCATE_WAIT_MS / 2;
/** Rebuilds the layout once per requested effect: right away for an undo, after the effect for a cast. */
export function useLayoutRefresh(
  adapter: NecroCompilerAdapter,
  setLayout: (layout: DungeonLayout) => void,
  jobs: readonly VfxJob[]
): void {
  const handled = useRef(-1);
  const timers = useRef<number[]>([]);
  const latest = jobs.length === 0 ? undefined : jobs[jobs.length - 1];
  useEffect(() => {
    if (latest === undefined || latest.id <= handled.current) return;
    handled.current = latest.id;
    const refresh = (): void => setLayout(adapter.buildDungeonLayout());
    if (latest.kind === "UNDO") refresh();
    else timers.current.push(window.setTimeout(refresh, CAST_REFRESH_MS));
  }, [adapter, setLayout, latest]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
}
