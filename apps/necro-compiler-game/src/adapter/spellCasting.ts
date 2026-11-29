/**
 * apps/necro-compiler-game/src/adapter/spellCasting.ts
 *
 * Applying a spell (surgical mutation) in memory or on disk.
 */

import type { MorpheusASTEngine, MutationRequest, MutationResult } from "../../../../packages/morpheus-ast-core/src/contracts.js";
import { NecroAdapterError } from "./errors.js";

/**
 * Casts a spell. When every splice targets a file held in memory (the pre-loaded
 * sample), the mutation is applied in memory and the dungeon is re-analysed.
 * Otherwise the splices are applied to files on disk.
 */
export async function applySpell(
  engine: MorpheusASTEngine,
  virtualSources: Map<string, string>,
  request: MutationRequest,
  reanalyzeVirtual: () => Promise<void>
): Promise<MutationResult> {
  const inMemory = request.splices.filter((s) => virtualSources.has(s.filePath)).length;
  if (inMemory > 0 && inMemory < request.splices.length) {
    throw new NecroAdapterError("castSpell: one spell cannot mix in-memory and on-disk files.");
  }
  return inMemory > 0
    ? castSpellInMemory(engine, virtualSources, request, reanalyzeVirtual)
    : engine.applySurgicalMutation(request);
}

/** Applies a single-file splice batch to an in-memory source and refreshes the analysis. */
async function castSpellInMemory(
  engine: MorpheusASTEngine,
  virtualSources: Map<string, string>,
  request: MutationRequest,
  reanalyzeVirtual: () => Promise<void>
): Promise<MutationResult> {
  const filePath = request.splices[0]!.filePath;
  if (request.splices.some((s) => s.filePath !== filePath)) {
    throw new NecroAdapterError("castSpell: one spell must target a single file.");
  }

  const startMs = Date.now();
  const source = virtualSources.get(filePath)!;
  // Throws on conflicts or invalid ranges before any state changes.
  const text = engine.applyMutationToText(source, request.splices);
  virtualSources.set(filePath, text.mutatedSource);
  await reanalyzeVirtual();

  return {
    mutationId: text.rollbackRecord.mutationId,
    filePath,
    splicesApplied: request.splices.length,
    mutatedSource: text.mutatedSource,
    rollbackRecord: text.rollbackRecord,
    durationMs: Date.now() - startMs,
  };
}
