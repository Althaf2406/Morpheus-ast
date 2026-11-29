/**
 * mutator/diffRegions.ts
 *
 * Locates the changed line regions of one mutation from its RollbackRecord.
 * Pure helpers used by diff.ts; nothing here edits source text.
 */

import type { RollbackRecord } from "../contracts.js";

/** Changed lines of one side pair, as 0-based inclusive line indexes. */
export interface Region {
  b1: number;
  b2: number;
  a1: number;
  a2: number;
}

/** 0-based index of the line that contains `offset`. */
export function lineIndexAt(text: string, offset: number): number {
  let count = 0;
  for (let i = 0; i < offset; i++) {
    if (text.charCodeAt(i) === 10) count++;
  }
  return count;
}

/** One region per segment, in ascending order, locating each segment in both texts. */
export function regionsOf(before: string, after: string, record: RollbackRecord): Region[] {
  const ascending = [...record.originalSegments].sort((x, y) => x.startIndex - y.startIndex);
  const regions: Region[] = [];
  let shift = 0;
  for (const seg of ascending) {
    const beforeStart = seg.startIndex;
    const beforeEnd = beforeStart + seg.originalText.length;
    const afterStart = beforeStart + shift;
    const afterEnd = afterStart + seg.replacementLength;
    if (afterEnd > after.length) {
      throw new RangeError("Mutated text is shorter than the rollback record describes.");
    }
    regions.push({
      b1: lineIndexAt(before, beforeStart),
      b2: lineIndexAt(before, beforeEnd),
      a1: lineIndexAt(after, afterStart),
      a2: lineIndexAt(after, afterEnd),
    });
    shift += seg.replacementLength - seg.originalText.length;
  }
  return regions;
}

/** Merges regions that share a line and drops regions whose lines did not change. */
export function changedRegions(regions: readonly Region[], beforeLines: string[], afterLines: string[]): Region[] {
  const merged: Region[] = [];
  for (const region of regions) {
    const prev = merged[merged.length - 1];
    if (prev !== undefined && region.b1 <= prev.b2) {
      prev.b2 = Math.max(prev.b2, region.b2);
      prev.a2 = Math.max(prev.a2, region.a2);
    } else {
      merged.push({ ...region });
    }
  }
  return merged.filter(
    (r) => beforeLines.slice(r.b1, r.b2 + 1).join("\n") !== afterLines.slice(r.a1, r.a2 + 1).join("\n")
  );
}

/** Groups regions whose context windows touch, so one hunk never repeats a line. */
export function groupRegions(regions: readonly Region[], contextLines: number): Region[][] {
  const groups: Region[][] = [];
  for (const region of regions) {
    const group = groups[groups.length - 1];
    const prev = group?.[group.length - 1];
    if (group !== undefined && prev !== undefined && region.b1 - prev.b2 - 1 <= 2 * contextLines) {
      group.push(region);
    } else {
      groups.push([region]);
    }
  }
  return groups;
}
