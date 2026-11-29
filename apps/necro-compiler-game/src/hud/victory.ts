import type { EntityVisualState } from "../entities/entityTransition.ts";

/** True when at least one Castable_Monster exists and every one is PURIFIED. */
export function isVictory(
  castableIds: ReadonlySet<string>,
  states: ReadonlyMap<string, EntityVisualState>
): boolean {
  if (castableIds.size === 0) return false;
  for (const id of castableIds) {
    if (states.get(id) !== "PURIFIED") return false;
  }
  return true;
}
