import type {
  FindingSeverity,
  LoadResult,
  MorpheusASTEngine,
  SecurityScanResult,
  TopologyGraph,
} from "morpheus-ast-core";
import { topFunctions } from "./topFunctions.js";
import type { RankedFunction } from "./topFunctions.js";

export function countBySeverity(
  findings: readonly SecurityScanResult[],
): Record<FindingSeverity, number> {
  const counts: Record<FindingSeverity, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    INFO: 0,
  };
  for (const finding of findings) counts[finding.severity] += 1;
  return counts;
}

/** Maps every function id in the topology graph to its display name. */
export function buildFunctionNames(graph: TopologyGraph): ReadonlyMap<string, string> {
  return new Map(graph.functions.map((fn) => [fn.id, fn.name]));
}

export async function rankFunctions(
  engine: MorpheusASTEngine,
  graph: TopologyGraph,
): Promise<readonly RankedFunction[]> {
  const ranked: RankedFunction[] = [];
  for (const fn of graph.functions) {
    const fault = await engine.injectFault(
      { targetFunctionId: fn.id, faultType: "UNCAUGHT_EXCEPTION" },
      graph,
    );
    ranked.push({
      functionId: fn.id,
      name: fn.name,
      filePath: fn.filePath,
      line: fn.range.startLine,
      blastRadiusScore: fault.blastRadiusScore,
    });
  }
  return topFunctions(ranked);
}

export function findFixable(
  engine: MorpheusASTEngine,
  findings: readonly SecurityScanResult[],
  loaded: LoadResult,
): ReadonlySet<string> {
  const sourceByPath = new Map(loaded.files.map((f) => [f.filePath, f.sourceText]));
  const ids = new Set<string>();
  for (const finding of findings) {
    const source = sourceByPath.get(finding.filePath);
    if (source !== undefined && engine.planRemediation(finding, source) !== null) {
      ids.add(finding.findingId);
    }
  }
  return ids;
}
