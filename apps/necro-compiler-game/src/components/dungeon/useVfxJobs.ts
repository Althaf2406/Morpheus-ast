import { useMemo, useRef } from "react";
import type { GrimoireEntry } from "../../spells/spellState.ts";
import type { VfxJob } from "./castVfxPlayer.ts";
/**
 * Effects owed for a Grimoire: a cast per entry, plus an undo per undone entry. The history
 * only grows and entries only flip to undone, so a spell that resolves between two frames
 * (or two renders) still leaves its job behind. Pure; job ids are positions in the list.
 */
export function syncJobs(known: readonly VfxJob[], history: readonly GrimoireEntry[]): readonly VfxJob[] {
  const next = [...known];
  const has = (kind: VfxJob["kind"], entityId: string, nth: number): boolean =>
    next.filter((j) => j.kind === kind && j.entityId === entityId).length > nth;
  const castsSeen = new Map<string, number>();
  for (const entry of history) {
    const nth = castsSeen.get(entry.entityId) ?? 0;
    castsSeen.set(entry.entityId, nth + 1);
    if (!has("CAST", entry.entityId, nth)) next.push({ id: next.length, kind: "CAST", entityId: entry.entityId });
    if (entry.undone && !has("UNDO", entry.entityId, nth)) {
      next.push({ id: next.length, kind: "UNDO", entityId: entry.entityId });
    }
  }
  return next.length === known.length ? known : next;
}
/** The jobs for `history`; the array identity changes only when a job is added. */
export function useVfxJobs(history: readonly GrimoireEntry[]): readonly VfxJob[] {
  const known = useRef<readonly VfxJob[]>([]);
  return useMemo(() => {
    known.current = syncJobs(known.current, history);
    return known.current;
  }, [history]);
}
