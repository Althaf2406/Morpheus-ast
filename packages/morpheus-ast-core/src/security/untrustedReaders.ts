/**
 * security/untrustedReaders.ts
 *
 * Defensive readers for untrusted JSON.
 */

import type { SourceRange } from "../contracts.js";

export type Bag = Record<string, unknown>;

export const asBag = (v: unknown): Bag => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Bag) : {});
export const asString = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
export const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const asFiniteNumber = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
export const firstString = (v: unknown): string | null => {
  const first = asArray(v)[0];
  return typeof first === "string" && first.length > 0 ? first : null;
};

/** Range for findings that have no line information: line 0 means "unknown". */
export const unknownLocation = (filePath: string): SourceRange => ({
  filePath,
  startLine: 0,
  startColumn: 0,
  endLine: 0,
  endColumn: 0,
  startIndex: 0,
  endIndex: 0,
});
