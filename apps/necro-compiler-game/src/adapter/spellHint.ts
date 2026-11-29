/**
 * apps/necro-compiler-game/src/adapter/spellHint.ts
 *
 * AI spell advisor request: asks how to destroy an entity from the real source of its function.
 */

import type {
  MorpheusASTEngine,
  TopologyGraph,
  BedrockPatchSuggestion,
  BedrockPatchRequest,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";
import { NecroAdapterError } from "./errors.js";
import type { DungeonLayout } from "./types.js";

export async function requestSpellHint(
  engine: MorpheusASTEngine,
  graph: TopologyGraph,
  analyzedSources: ReadonlyMap<string, string>,
  entityId: string,
  layout: DungeonLayout
): Promise<BedrockPatchSuggestion> {
  const room = layout.rooms.find((r) => r.entities.some((e) => e.entityId === entityId));
  if (room === undefined) {
    throw new NecroAdapterError(`Entity "${entityId}" not found in dungeon layout.`);
  }
  const fn = graph.functions.find((f) => f.id === room.id);
  const file = fn === undefined ? undefined : analyzedSources.get(fn.filePath);
  if (fn === undefined || file === undefined) {
    throw new NecroAdapterError(`No source available for the function in room "${room.id}".`);
  }

  // The advisor needs a fault to reason about; use the most common one for a monster.
  const fault = await engine.injectFault(
    { targetFunctionId: fn.id, faultType: "UNCAUGHT_EXCEPTION" },
    graph
  );

  const patchRequest: BedrockPatchRequest = {
    faultResult: fault,
    topologyGraph: graph,
    targetFunctionSource: file.slice(fn.range.startIndex, fn.range.endIndex),
  };

  return engine.generateBedrockPatch(patchRequest);
}
