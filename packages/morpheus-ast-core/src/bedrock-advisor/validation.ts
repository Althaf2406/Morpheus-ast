/**
 * bedrock-advisor/validation.ts
 *
 * Validation of untrusted model output. Every splice is checked before it is mapped to
 * file offsets; any problem rejects the whole patch.
 */

import type { FunctionNode, SpliceRange } from "../contracts.js";
import { splitsSurrogatePair } from "../mutator/index.js";

/** Upper bounds on what a single suggestion may contain. */
export const MAX_SPLICES = 20;
export const MAX_REPLACEMENT_CHARS = 20_000;
export const MAX_DESCRIPTION_CHARS = 200;
export const MAX_RATIONALE_CHARS = 500;

export type Validation =
  | { readonly ok: true; readonly splices: SpliceRange[]; readonly rationale: string; readonly confidence: number }
  | { readonly ok: false; readonly reason: string; readonly rationale: string };

export function validate(text: string, target: FunctionNode, source: string): Validation {
  const parsed = extractJsonObject(text);
  if (parsed === null) {
    return { ok: false, reason: "the response was not a JSON object", rationale: "" };
  }

  const rationale = typeof parsed["rationale"] === "string" ? parsed["rationale"].slice(0, MAX_RATIONALE_CHARS) : "";
  const rawConfidence = parsed["confidence"];
  const confidence =
    typeof rawConfidence === "number" && Number.isFinite(rawConfidence)
      ? Math.min(1, Math.max(0, rawConfidence))
      : 0;

  const rawSplices = parsed["splices"];
  if (!Array.isArray(rawSplices)) {
    return { ok: false, reason: "'splices' is missing or not an array", rationale };
  }
  if (rawSplices.length > MAX_SPLICES) {
    return { ok: false, reason: `more than ${MAX_SPLICES} splices`, rationale };
  }

  const relative: { start: number; end: number; replacement: string; description: string }[] = [];
  for (let i = 0; i < rawSplices.length; i++) {
    const problem = checkSplice(rawSplices[i], source);
    if (typeof problem === "string") {
      return { ok: false, reason: `splice ${i}: ${problem}`, rationale };
    }
    relative.push(problem);
  }

  const ordered = [...relative].sort((a, b) => a.start - b.start);
  for (let i = 1; i < ordered.length; i++) {
    const prev = ordered[i - 1]!;
    const cur = ordered[i]!;
    if (cur.start < prev.end || cur.start === prev.start) {
      return { ok: false, reason: "splices overlap or share a start offset", rationale };
    }
  }

  const splices: SpliceRange[] = relative.map((s) => ({
    filePath: target.filePath,
    startIndex: target.range.startIndex + s.start,
    endIndex: target.range.startIndex + s.end,
    replacement: s.replacement,
    description: s.description,
  }));
  return { ok: true, splices, rationale: rationale || "No rationale provided by model.", confidence };
}

/** Reads the first JSON object in the text, tolerating prose or code fences around it. */
function extractJsonObject(text: string): Record<string, unknown> | null {
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first < 0 || last <= first) return null;
  try {
    const value: unknown = JSON.parse(text.slice(first, last + 1));
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** Returns the validated splice (function-relative) or a short reason it was rejected. */
function checkSplice(
  raw: unknown,
  source: string
): { start: number; end: number; replacement: string; description: string } | string {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return "not an object";
  const item = raw as Record<string, unknown>;

  const start = item["startIndex"];
  const end = item["endIndex"];
  if (typeof start !== "number" || typeof end !== "number" || !Number.isInteger(start) || !Number.isInteger(end)) {
    return "startIndex and endIndex must be integers";
  }
  if (start < 0 || end < start || end > source.length) {
    return `range [${start}, ${end}) is outside the function (length ${source.length})`;
  }
  if (splitsSurrogatePair(source, start) || splitsSurrogatePair(source, end)) {
    return "a boundary falls inside a surrogate pair";
  }

  const replacement = item["replacement"];
  if (typeof replacement !== "string") return "replacement must be a string";
  if (replacement.length > MAX_REPLACEMENT_CHARS) return "replacement is too long";

  const description =
    typeof item["description"] === "string" && item["description"].length > 0
      ? item["description"].slice(0, MAX_DESCRIPTION_CHARS)
      : "AI-suggested patch";

  return { start, end, replacement, description };
}
