/**
 * blast-radius/cascade.ts
 *
 * Cascade propagation through the call graph.
 *
 * Governance (.kiro/steering/00-skeleton-isolation.md):
 *   - Zero domain-specific vocabulary
 *   - Zero `any` types
 */

import type {
  FaultType,
  TopologyGraph,
  FunctionNode,
  CascadeStep,
} from "../contracts.js";
import { buildFunctionMap } from "./graph.js";

/**
 * BFS from target node following call edges downward.
 * Propagation stops at a node that has proper error handling
 * (unless the fault type bypasses all guards).
 */
export function propagateCascade(
  target: FunctionNode,
  graph: TopologyGraph,
  adjacency: Map<string, string[]>,
  faultType: FaultType
): CascadeStep[] {
  const steps: CascadeStep[] = [];
  const visited = new Set<string>([target.id]);
  const queue: Array<{ id: string; depth: number }> = [{ id: target.id, depth: 0 }];

  const functionMap = buildFunctionMap(graph);

  while (queue.length > 0) {
    const current = queue.shift();
    if (current == null) break;

    const neighbors = adjacency.get(current.id) ?? [];

    for (const neighborId of neighbors) {
      if (visited.has(neighborId)) continue;
      visited.add(neighborId);

      const neighbor = functionMap.get(neighborId);
      if (neighbor == null) continue;

      const reason = determineCascadeReason(neighbor, faultType);
      if (reason == null) continue; // node is protected — cascade stops here

      steps.push({ functionId: neighborId, reason, depth: current.depth + 1 });
      queue.push({ id: neighborId, depth: current.depth + 1 });
    }
  }

  return steps;
}

/**
 * Returns the cascade reason if propagation should continue through this node,
 * or null if the node is adequately protected against the given fault type.
 */
export function determineCascadeReason(
  fn: FunctionNode,
  faultType: FaultType
): CascadeStep["reason"] | null {
  switch (faultType) {
    case "UNCAUGHT_EXCEPTION":
      return fn.hasUncaughtException ? "NO_TRY_CATCH" : null;

    case "NETWORK_FAILURE":
      // Propagates through nodes with no fallback (approximated as uncaught exception)
      return fn.hasUncaughtException ? "NO_FALLBACK" : null;

    case "LATENCY":
      // Latency cascades through all reachable nodes (timeout can propagate everywhere)
      return "TAINT_PROPAGATION";

    case "EXTREME_PAYLOAD":
      // Propagates through nodes that could receive tainted data
      return fn.parameterCount > 0 ? "TAINT_PROPAGATION" : null;
  }
}
