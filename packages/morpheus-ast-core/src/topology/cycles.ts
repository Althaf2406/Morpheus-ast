import type { FunctionNode, CallEdge } from "../contracts.js";

/** Cycle detection (DFS with colour marking). */
export function detectCycles(
  functions: readonly FunctionNode[],
  edges: readonly CallEdge[]
): string[][] {
  const adj = new Map<string, string[]>();
  for (const fn of functions) adj.set(fn.id, []);
  for (const e of edges) {
    adj.get(e.callerId)?.push(e.calleeId);
  }

  type Color = "WHITE" | "GRAY" | "BLACK";
  const color = new Map<string, Color>();
  for (const fn of functions) color.set(fn.id, "WHITE");

  const cycles: string[][] = [];
  const path: string[] = [];

  const dfs = (id: string): void => {
    color.set(id, "GRAY");
    path.push(id);

    for (const neighbor of adj.get(id) ?? []) {
      if (color.get(neighbor) === "GRAY") {
        // Found a back-edge — extract the cycle
        const cycleStart = path.indexOf(neighbor);
        if (cycleStart !== -1) {
          cycles.push(path.slice(cycleStart));
        }
      } else if (color.get(neighbor) === "WHITE") {
        dfs(neighbor);
      }
    }

    path.pop();
    color.set(id, "BLACK");
  };

  for (const fn of functions) {
    if (color.get(fn.id) === "WHITE") dfs(fn.id);
  }

  return cycles;
}
