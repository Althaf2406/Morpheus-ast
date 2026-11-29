/** A function with its blast-radius score for an UNCAUGHT_EXCEPTION fault. */
export interface RankedFunction {
  readonly functionId: string;
  readonly name: string;
  readonly filePath: string;
  readonly line: number;
  readonly blastRadiusScore: number;
}

export const TOP_FUNCTION_COUNT = 5;

/**
 * Returns the top `min(limit, n)` functions by blast-radius score, highest
 * first. Ties break by function id ascending so output is deterministic.
 * The input is not modified.
 */
export function topFunctions(
  functions: readonly RankedFunction[],
  limit: number = TOP_FUNCTION_COUNT
): readonly RankedFunction[] {
  const sorted = [...functions].sort((a, b) => {
    if (b.blastRadiusScore !== a.blastRadiusScore) {
      return b.blastRadiusScore - a.blastRadiusScore;
    }
    if (a.functionId < b.functionId) return -1;
    return a.functionId > b.functionId ? 1 : 0;
  });
  return sorted.slice(0, Math.max(0, Math.min(limit, sorted.length)));
}
