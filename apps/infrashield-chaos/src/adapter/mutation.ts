/**
 * apps/infrashield-chaos/src/adapter/mutation.ts
 *
 * Applies a splice request to one file's text through the core and describes the outcome.
 */
import type {
  MorpheusASTEngine,
  MutationRequest,
  MutationResult,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";

export function mutateText(engine: MorpheusASTEngine, source: string, filePath: string, request: MutationRequest): MutationResult {
  const text = engine.applyMutationToText(source, request.splices);
  return {
    mutationId: text.rollbackRecord.mutationId,
    filePath,
    splicesApplied: request.splices.length,
    mutatedSource: text.mutatedSource,
    rollbackRecord: text.rollbackRecord,
    durationMs: 0,
  };
}
