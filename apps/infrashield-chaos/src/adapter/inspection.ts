/**
 * apps/infrashield-chaos/src/adapter/inspection.ts
 *
 * Diff, target function and before/after fingerprints of a mutation, computed by the core.
 */
import type {
  MorpheusASTEngine,
  MutationResult,
  TopologyGraph,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";
import type { DerivedState } from "./stateSnapshot.js";

export type Inspection = Pick<DerivedState, "lastDiff" | "targetFunction" | "fingerprints">;

export async function recordInspection(
  engine: MorpheusASTEngine,
  graph: TopologyGraph | null,
  result: MutationResult,
  original: string,
  startIndex: number
): Promise<Inspection> {
  const [before, afterMutation] = await Promise.all([
    engine.fingerprintText(original),
    engine.fingerprintText(result.mutatedSource),
  ]);
  return {
    lastDiff: engine.computeMutationDiff(result.rollbackRecord, result.mutatedSource),
    targetFunction:
      graph?.functions.find(
        (f) => f.filePath === result.filePath && f.range.startIndex <= startIndex && startIndex < f.range.endIndex
      )?.name ?? null,
    fingerprints: { before, afterMutation, afterRollback: null },
  };
}
