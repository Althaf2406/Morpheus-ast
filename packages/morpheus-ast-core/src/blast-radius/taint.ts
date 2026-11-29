/**
 * blast-radius/taint.ts
 *
 * Taint path analysis (prototype-pollution safe: no Object.assign on
 * untrusted input, no __proto__ or constructor key access).
 *
 * Governance (.kiro/steering/00-skeleton-isolation.md):
 *   - Zero domain-specific vocabulary
 *   - Zero `any` types
 */

import type {
  FaultType,
  TopologyGraph,
  FunctionNode,
  TaintPath,
} from "../contracts.js";

export function computeTaintPaths(
  target: FunctionNode,
  graph: TopologyGraph,
  adjacency: Map<string, string[]>,
  faultType: FaultType
): TaintPath[] {
  if (faultType !== "EXTREME_PAYLOAD" && faultType !== "UNCAUGHT_EXCEPTION") {
    return [];
  }

  const taintType =
    faultType === "EXTREME_PAYLOAD" ? "PAYLOAD_OVERFLOW" : "PROTOTYPE_POLLUTION";

  const paths: TaintPath[] = [];
  const visited = new Set<string>([target.id]);

  // DFS to find all reachable sink nodes
  const dfs = (currentId: string, pathSoFar: string[]): void => {
    const neighbors = adjacency.get(currentId) ?? [];

    for (const neighborId of neighbors) {
      if (visited.has(neighborId)) continue;
      visited.add(neighborId);

      const newPath = [...pathSoFar, neighborId];
      paths.push({
        sourceId: target.id,
        sinkId: neighborId,
        path: newPath,
        taintType,
      });

      dfs(neighborId, newPath);
    }
  };

  dfs(target.id, [target.id]);

  // Prototype pollution check: flag any function whose name or params
  // could be a __proto__ access path — safe string comparison only
  if (faultType === "EXTREME_PAYLOAD") {
    for (const fn of graph.functions) {
      const isProtoSink =
        fn.name.includes("assign") ||
        fn.name.includes("merge") ||
        fn.name.includes("extend") ||
        fn.name.includes("defaults");

      if (isProtoSink && !visited.has(fn.id)) {
        paths.push({
          sourceId: target.id,
          sinkId: fn.id,
          path: [target.id, fn.id],
          taintType: "PROTOTYPE_POLLUTION",
        });
      }
    }
  }

  return paths;
}
