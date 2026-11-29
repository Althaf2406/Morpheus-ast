/**
 * blast-radius/centrality.ts
 *
 * Betweenness centrality (Brandes algorithm, simplified).
 *
 * Governance (.kiro/steering/00-skeleton-isolation.md):
 *   - Zero domain-specific vocabulary
 *   - Zero `any` types
 */

import type { TopologyGraph } from "../contracts.js";

export function computeBetweennessCentrality(
  targetId: string,
  graph: TopologyGraph,
  adjacency: Map<string, string[]>
): number {
  const nodes = graph.functions.map((f) => f.id);
  const n = nodes.length;
  if (n <= 1) return 0;

  let betweenness = 0;

  for (const source of nodes) {
    if (source === targetId) continue;

    // BFS to find shortest paths from source
    const dist = new Map<string, number>();
    const sigma = new Map<string, number>(); // number of shortest paths
    const pred = new Map<string, string[]>(); // predecessors

    for (const node of nodes) {
      dist.set(node, -1);
      sigma.set(node, 0);
      pred.set(node, []);
    }

    dist.set(source, 0);
    sigma.set(source, 1);

    const queue: string[] = [source];
    const stack: string[] = [];

    while (queue.length > 0) {
      const v = queue.shift()!;
      stack.push(v);

      for (const w of adjacency.get(v) ?? []) {
        if (dist.get(w) === -1) {
          queue.push(w);
          dist.set(w, (dist.get(v) ?? 0) + 1);
        }
        if (dist.get(w) === (dist.get(v) ?? 0) + 1) {
          sigma.set(w, (sigma.get(w) ?? 0) + (sigma.get(v) ?? 0));
          pred.get(w)!.push(v);
        }
      }
    }

    // Accumulate dependencies
    const delta = new Map<string, number>();
    for (const node of nodes) delta.set(node, 0);

    while (stack.length > 0) {
      const w = stack.pop()!;
      for (const v of pred.get(w) ?? []) {
        const sigmaV = sigma.get(v) ?? 1;
        const sigmaW = sigma.get(w) ?? 1;
        const contribution = (sigmaV / sigmaW) * (1 + (delta.get(w) ?? 0));
        delta.set(v, (delta.get(v) ?? 0) + contribution);
      }
      if (w === targetId) {
        betweenness += delta.get(w) ?? 0;
      }
    }
  }

  // Normalize to [0, 1]
  const maxBetweenness = (n - 1) * (n - 2);
  return maxBetweenness > 0 ? betweenness / maxBetweenness : 0;
}
