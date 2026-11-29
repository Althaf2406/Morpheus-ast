/**
 * blast-radius/fault-injector.ts
 *
 * Fault Injection Engine — simulates latency, network failure,
 * extreme payload, and uncaught exception faults against a TopologyGraph.
 *
 * Governance (.kiro/steering/00-skeleton-isolation.md):
 *   - Zero domain-specific vocabulary
 *   - Zero `any` types
 *   - Pure graph analysis — does NOT mutate source files
 *   - Prototype-pollution safe (no Object.assign on untrusted input,
 *     no __proto__ or constructor key access)
 */

import type {
  FaultInjectionRequest,
  FaultInjectionResult,
  TopologyGraph,
  FunctionNode,
} from "../contracts.js";
import { propagateCascade } from "./cascade.js";
import { computeTaintPaths } from "./taint.js";
import { computeBetweennessCentrality } from "./centrality.js";
import { buildAdjacency, bfsReachable } from "./graph.js";

// ─────────────────────────────────────────────────────────────────────────────
// Custom error
// ─────────────────────────────────────────────────────────────────────────────

export class FaultInjectionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FaultInjectionError";
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// FaultInjector
// ─────────────────────────────────────────────────────────────────────────────

export class FaultInjector {
  /**
   * Injects a fault into the topology graph and returns the computed
   * blast-radius result. Pure analysis — no source file mutation.
   */
  inject(
    request: FaultInjectionRequest,
    graph: TopologyGraph
  ): FaultInjectionResult {
    const startMs = Date.now();

    const target = this.requireFunction(request.targetFunctionId, graph);
    const adjacency = buildAdjacency(graph);

    const cascadePath = propagateCascade(target, graph, adjacency, request.faultType);
    const affectedNodes = [target.id, ...cascadePath.map((s) => s.functionId)];
    const taintPaths = computeTaintPaths(target, graph, adjacency, request.faultType);
    const centralityScore = computeBetweennessCentrality(target.id, graph, adjacency);
    const blastRadiusScore = affectedNodes.length / Math.max(graph.functions.length, 1);

    return {
      targetFunctionId: target.id,
      faultType: request.faultType,
      affectedNodes,
      cascadePath,
      taintPaths,
      centralityScore,
      blastRadiusScore,
      durationMs: Date.now() - startMs,
    };
  }

  private requireFunction(id: string, graph: TopologyGraph): FunctionNode {
    const fn = graph.functions.find((f) => f.id === id);
    if (fn == null) {
      throw new FaultInjectionError(
        `Function ID "${id}" not found in topology graph (${graph.functions.length} functions indexed).`
      );
    }
    return fn;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Pure blast-radius analysis (no fault injection)
// ─────────────────────────────────────────────────────────────────────────────

export function computeBlastRadius(
  functionId: string,
  graph: TopologyGraph
): import("../contracts.js").BlastRadiusResult {
  const startMs = Date.now();

  const adj = buildAdjacency(graph);

  const reachable = bfsReachable(functionId, adj);
  const centralityScore = computeBetweennessCentrality(functionId, graph, adj);

  // Sort all nodes by centrality to compute rank
  const allNodes = graph.functions.map((f) => f.id);
  const scores = allNodes.map((id) => ({
    id,
    score: computeBetweennessCentrality(id, graph, adj),
  }));
  scores.sort((a, b) => b.score - a.score);
  const rank = scores.findIndex((s) => s.id === functionId) + 1;

  return {
    functionId,
    centralityRank: rank,
    centralityScore,
    reachabilityScore: reachable.length / Math.max(graph.functions.length, 1),
    reachableNodes: reachable,
    durationMs: Date.now() - startMs,
  };
}
