import { useRef } from "react";
import type { GrimoireEntry } from "../spells/spellState.ts";

/**
 * View-level cast times: the first render that shows an entry stamps it with the current time.
 * Entries are append-only, so a stamp never changes. Nothing is written to the game state.
 */
export function useEntryTimestamps(history: readonly GrimoireEntry[]): ReadonlyMap<number, number> {
  const stamps = useRef(new Map<number, number>());
  if (history.length === 0) stamps.current.clear();
  for (const entry of history) {
    if (!stamps.current.has(entry.id)) stamps.current.set(entry.id, Date.now());
  }
  return stamps.current;
}
