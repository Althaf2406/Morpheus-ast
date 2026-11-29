/**
 * apps/necro-compiler-game/src/adapter/inspection.ts
 *
 * Diff and before/after fingerprints of a spell, computed by the core.
 */

import type { MorpheusASTEngine, MutationResult, MutationDiff } from "../../../../packages/morpheus-ast-core/src/contracts.js";
import type { SourceFingerprints } from "./types.js";

export interface Inspection {
  readonly lastDiff: MutationDiff;
  readonly targetFunction: string | null;
  readonly fingerprints: SourceFingerprints;
}

/** Computes the diff and the before/after fingerprints of a spell. */
export async function recordInspection(
  engine: MorpheusASTEngine,
  mutation: MutationResult,
  target: string | null
): Promise<Inspection> {
  const { rollbackRecord, mutatedSource } = mutation;
  const original = engine.rollbackMutationText(mutatedSource, rollbackRecord);
  const [before, afterMutation] = await Promise.all([
    engine.fingerprintText(original),
    engine.fingerprintText(mutatedSource),
  ]);
  return {
    lastDiff: engine.computeMutationDiff(rollbackRecord, mutatedSource),
    targetFunction: target,
    fingerprints: { before, afterMutation, afterRollback: null },
  };
}
