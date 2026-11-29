/**
 * apps/necro-compiler-game/src/components/dungeon/roomTint.ts
 *
 * Room_Tint_Map: pure mapping from a room's Dominant_Finding to a tint color and wall height scale.
 *
 * Colors come from ROOM_TINTS in design/tokens.ts, the single definition of every tint.
 */

import { ROOM_TINTS } from "../../design/tokens.ts";

export type FindingCategoryTag = "uncaught" | "unused-var" | "loose-eq" | "empty-catch" | "var";
export type DominantFinding = FindingCategoryTag | "none";

export interface RoomTint {
  readonly color: string;
  readonly wallHeightScale: number;
}

/** Tie-break order, highest priority first. */
const TIE_ORDER: readonly FindingCategoryTag[] = [
  "uncaught",
  "unused-var",
  "loose-eq",
  "empty-catch",
  "var",
];

export const ROOM_TINT_MAP: Readonly<Record<DominantFinding, RoomTint>> = {
  uncaught: { color: ROOM_TINTS.uncaught, wallHeightScale: 1.15 },
  "unused-var": { color: ROOM_TINTS["unused-var"], wallHeightScale: 0.9 },
  "loose-eq": { color: ROOM_TINTS["loose-eq"], wallHeightScale: 1.0 },
  "empty-catch": { color: ROOM_TINTS["empty-catch"], wallHeightScale: 1.05 },
  var: { color: ROOM_TINTS.var, wallHeightScale: 0.95 },
  none: { color: ROOM_TINTS.none, wallHeightScale: 0.8 },
};

/** Most frequent tag; ties resolve by TIE_ORDER; empty input is "none". */
export function dominantFinding(categories: readonly FindingCategoryTag[]): DominantFinding {
  if (categories.length === 0) return "none";
  const counts = new Map<FindingCategoryTag, number>();
  for (const c of categories) counts.set(c, (counts.get(c) ?? 0) + 1);
  let best: DominantFinding = "none";
  let bestCount = 0;
  for (const tag of TIE_ORDER) {
    const n = counts.get(tag) ?? 0;
    if (n > bestCount) {
      best = tag;
      bestCount = n;
    }
  }
  return best;
}

export function tintFor(categories: readonly FindingCategoryTag[]): RoomTint {
  return ROOM_TINT_MAP[dominantFinding(categories)];
}
