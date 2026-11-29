import { useRef } from "react";
import type { EntityTarget } from "../spells/entityIndex.ts";
import type { GrimoireEntry } from "../spells/spellState.ts";
/**
 * View-level record of the monster and room each entry was cast on. The layout is rebuilt after a
 * cast and may no longer list that monster, so the first render that shows an entry keeps its target.
 * Nothing is written to the game state.
 */
export function useEntryTargets(
  history: readonly GrimoireEntry[],
  lookup: ReadonlyMap<string, EntityTarget>,
): ReadonlyMap<number, EntityTarget> {
  const kept = useRef(new Map<number, EntityTarget>());
  if (history.length === 0) kept.current.clear();
  for (const entry of history) {
    const target = lookup.get(entry.entityId);
    if (!kept.current.has(entry.id) && target !== undefined) kept.current.set(entry.id, target);
  }
  return kept.current;
}
