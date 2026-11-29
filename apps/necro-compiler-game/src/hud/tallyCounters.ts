/**
 * apps/necro-compiler-game/src/hud/tallyCounters.ts
 *
 * Tally_Counters render model: per-category finding counts and the purified count.
 * Pure function of the room findings and the current visual-state map.
 */
import type { EntityVisualState } from "../entities/entityTransition.ts";

export interface CategoryCount<C extends string = string> {
  readonly category: C;
  readonly count: number;
}

export interface TallyModel<C extends string = string> {
  readonly categories: readonly CategoryCount<C>[];
  readonly purified: number;
}

/**
 * Counts findings per category (in first-seen order) and entities whose state is PURIFIED.
 * Re-evaluating with a changed state map reports the new purified count.
 */
export function tallyModel<C extends string>(
  findings: readonly { readonly category: C }[],
  states: ReadonlyMap<string, EntityVisualState>
): TallyModel<C> {
  const counts = new Map<C, number>();
  for (const finding of findings) {
    counts.set(finding.category, (counts.get(finding.category) ?? 0) + 1);
  }
  let purified = 0;
  for (const visual of states.values()) {
    if (visual === "PURIFIED") purified += 1;
  }
  const categories = Array.from(counts, ([category, count]) => ({ category, count }));
  return { categories, purified };
}
