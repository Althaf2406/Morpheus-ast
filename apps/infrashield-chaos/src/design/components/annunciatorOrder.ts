// --- Pure lamp ordering for the Annunciator ---

export interface LampSpec {
  readonly id: string;
  readonly label: string;
  /** Compact text for the tile; the full label stays in title and aria-label. */
  readonly short?: string;
  readonly kind: "target" | "affected";
}

/**
 * Builds the lamp list in Reveal_Order: the target first, then each affected id in the
 * given order. Duplicates and the target id inside `affectedOrder` are dropped.
 */
export function orderLamps(
  targetId: string | null,
  affectedOrder: readonly string[],
  labelOf: (id: string) => string,
): readonly LampSpec[] {
  const seen = new Set<string>();
  const lamps: LampSpec[] = [];
  const push = (id: string, kind: LampSpec["kind"]): void => {
    if (seen.has(id)) return;
    seen.add(id);
    lamps.push({ id, label: labelOf(id), kind });
  };
  if (targetId !== null) push(targetId, "target");
  for (const id of affectedOrder) push(id, "affected");
  return lamps;
}

/** The ids of the first `count` lamps (count clamped to the lamp list length). */
export function litIdsFromCount(lamps: readonly LampSpec[], count: number): ReadonlySet<string> {
  const n = Number.isFinite(count) ? Math.max(0, Math.min(lamps.length, Math.floor(count))) : 0;
  return new Set(lamps.slice(0, n).map((lamp) => lamp.id));
}
