/**
 * security/findingId.ts
 *
 * Content-derived finding ids, and attachment of a finding to its innermost function.
 */

import type {
  FindingCategory,
  FindingSeverity,
  SecurityScanResult,
  SourceRange,
  TopologyGraph,
} from "../contracts.js";
import { samePath } from "./paths.js";

export type Scanner = SecurityScanResult["sourceScanner"];

export interface Draft {
  severity: FindingSeverity;
  category: FindingCategory;
  title: string;
  description: string;
  filePath: string;
  range: SourceRange;
  sourceScanner: Scanner;
  cweId: string | null;
  cvssScore: number | null;
}

/**
 * Hands out finding ids that depend only on the finding's content, so the same input always
 * yields the same ids. Only exact duplicates within one batch get an ordinal suffix.
 */
export class IdAllocator {
  private readonly seen = new Map<string, number>();
  next(parts: readonly string[]): string {
    const base = `finding-${contentHash(parts.join("\u0000"))}`;
    const count = (this.seen.get(base) ?? 0) + 1;
    this.seen.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  }
}

/** 53-bit string hash (cyrb53), rendered as 14 hex digits. */
export function contentHash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const value = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return value.toString(16).padStart(14, "0");
}

/** `discriminator` separates findings of one category in one place, e.g. a variable name. */
export function make(ids: IdAllocator, draft: Draft, functionId: string | null, discriminator: string): SecurityScanResult {
  const findingId = ids.next([draft.sourceScanner, draft.category, functionId ?? draft.filePath, discriminator]);
  return { findingId, functionId, ...draft };
}

/** The innermost function containing the finding's first line, or null when the line is unknown. */
export function findFunctionId(range: SourceRange, graph: TopologyGraph): string | null {
  if (range.startLine < 1) return null;
  let best: { id: string; span: number } | null = null;
  for (const fn of graph.functions) {
    if (!samePath(fn.filePath, range.filePath)) continue;
    if (fn.range.startLine > range.startLine || fn.range.endLine < range.startLine) continue;
    const span = fn.range.endLine - fn.range.startLine;
    if (best === null || span < best.span) best = { id: fn.id, span };
  }
  return best === null ? null : best.id;
}
