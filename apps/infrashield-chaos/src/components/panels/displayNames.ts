// --- Pure display helpers for rack readouts ---
const SHORT_FAULT: Readonly<Record<string, string>> = {
  UNCAUGHT_EXCEPTION: "EXCEPTION",
  NETWORK_FAILURE: "NETWORK",
  EXTREME_PAYLOAD: "PAYLOAD",
  LATENCY: "LATENCY",
};
/** Last path segment of a file path ("sample/api-gateway.ts" -> "api-gateway.ts"). */
export function basename(filePath: string): string {
  const parts = filePath.split(/[\\/]/);
  return parts[parts.length - 1] ?? filePath;
}
/** Short readout label for a fault type; unknown types are shown as is. */
export function faultShortLabel(faultType: string): string {
  return SHORT_FAULT[faultType] ?? faultType;
}
/** Start offsets of the words of a camelCase, snake_case or kebab-case identifier. */
function wordStarts(name: string): readonly number[] {
  const starts: number[] = [];
  for (const m of name.matchAll(/[A-Z]+(?![a-z])|[A-Z]?[a-z0-9]+/g)) starts.push(m.index);
  return starts;
}
/** First word of an identifier (lower-cased), or null when it has a single word. */
function firstWord(name: string): string | null {
  const starts = wordStarts(name);
  if (starts.length < 2) return null;
  return name.slice(starts[0], starts[1]).replace(/[_-]+$/, "").toLowerCase();
}
/**
 * Short lamp labels for sibling names. A first word shared by two or more siblings
 * (handleGetUsers, handleGetConfig) is dropped from each of them (GetUsers, GetConfig);
 * names without a shared first word are kept. Any label that would collide keeps its full name.
 */
export function shortLampLabels(names: readonly string[]): readonly string[] {
  const words = names.map(firstWord);
  const counts = new Map<string, number>();
  for (const w of words) if (w !== null) counts.set(w, (counts.get(w) ?? 0) + 1);
  const shortened = names.map((n, i) => {
    const w = words[i];
    return w !== null && w !== undefined && (counts.get(w) ?? 0) >= 2 ? n.slice(wordStarts(n)[1]) : n;
  });
  const uses = new Map<string, number>();
  for (const s of shortened) uses.set(s, (uses.get(s) ?? 0) + 1);
  return shortened.map((s, i) => ((uses.get(s) ?? 0) > 1 ? names[i] ?? s : s));
}
