/**
 * blast-radius/graph.ts
 *
 * Graph helpers shared by the fault injection and blast-radius analyses.
 *
 * Governance (.kiro/steering/00-skeleton-isolation.md):
 *   - Zero domain-specific vocabulary
 *   - Zero `any` types
 */

import type { TopologyGraph, FunctionNode } from "../contracts.js";

export function buildAdjacency(graph: TopologyGraph): Map<string, string[]> {
  const adj = new Map<string, string[]>();

  for (const fn of graph.functions) {
    adj.set(fn.id, []);
  }

  for (const edge of graph.edges) {
    const callerList = adj.get(edge.callerId);
    if (callerList != null) {
      callerList.push(edge.calleeId);
    }
  }

  return adj;
}

export function buildFunctionMap(graph: TopologyGraph): Map<string, FunctionNode> {
  const map = new Map<string, FunctionNode>();
  for (const fn of graph.functions) {
    map.set(fn.id, fn);
  }
  return map;
}

export function bfsReachable(startId: string, adj: Map<string, string[]>): string[] {
  const visited = new Set<string>([startId]);
  const queue = [startId];
  const reachable: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const neighbor of adj.get(current) ?? []) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        reachable.push(neighbor);
        queue.push(neighbor);
      }
    }
  }

  return reachable;
}
