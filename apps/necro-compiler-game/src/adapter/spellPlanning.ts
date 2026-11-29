/**
 * apps/necro-compiler-game/src/adapter/spellPlanning.ts
 *
 * Planning of the spell (fix) for a finding and location of the function a spell targets.
 */

import type {
  MorpheusASTEngine,
  TopologyGraph,
  SecurityScanResult,
  MutationRequest,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";

/** Asks the core planner for the fix of a finding; null when no safe fix exists. */
export function planSpell(
  engine: MorpheusASTEngine,
  analyzedSources: ReadonlyMap<string, string>,
  finding: SecurityScanResult
): MutationRequest | null {
  const source = analyzedSources.get(finding.filePath);
  if (source === undefined) return null;
  return engine.planRemediation(finding, source, { errorCause: true });
}

/** Name of the function that contains the first splice of a spell, or null. */
export function functionNameAt(graph: TopologyGraph | null, request: MutationRequest): string | null {
  const first = request.splices[0];
  if (first === undefined) return null;
  const fn = graph?.functions.find(
    (f) => f.filePath === first.filePath && f.range.startIndex <= first.startIndex && first.startIndex < f.range.endIndex
  );
  return fn?.name ?? null;
}
