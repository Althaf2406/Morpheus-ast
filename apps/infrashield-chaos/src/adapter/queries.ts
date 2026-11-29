/**
 * apps/infrashield-chaos/src/adapter/queries.ts
 *
 * Read-only snapshots for the SRE dashboard and the Live Engine Inspector.
 */
import type { SecurityScanResult, TopologyGraph } from "../../../../packages/morpheus-ast-core/src/contracts.js";
import type { DerivedState } from "./stateSnapshot.js";
import type { InspectorTelemetry, SREDashboardData } from "./types.js";

export function buildSREDashboard(
  graph: TopologyGraph | null,
  findings: readonly SecurityScanResult[],
  d: DerivedState
): SREDashboardData {
  if (graph == null) {
    return {
      totalFunctions: 0, totalEdges: 0, totalCircularDeps: 0,
      avgComplexity: 0, maxComplexity: 0, criticalFindings: 0,
      highFindings: 0, lastFault: null, lastPatch: null,
    };
  }

  const complexities = graph.functions.map((f) => f.cyclomaticComplexity);
  const avg = complexities.reduce((a, b) => a + b, 0) / Math.max(complexities.length, 1);
  const max = complexities.reduce((a, b) => Math.max(a, b), 0);

  return {
    totalFunctions: graph.functions.length,
    totalEdges: graph.edges.length,
    totalCircularDeps: graph.circularDepCount,
    avgComplexity: Math.round(avg * 10) / 10,
    maxComplexity: max,
    criticalFindings: findings.filter((f) => f.severity === "CRITICAL").length,
    highFindings: findings.filter((f) => f.severity === "HIGH").length,
    lastFault: d.lastFault,
    lastPatch: d.lastPatch,
  };
}

export function buildInspectorTelemetry(
  graph: TopologyGraph | null,
  findings: readonly SecurityScanResult[],
  d: DerivedState
): InspectorTelemetry {
  const { before, afterRollback } = d.fingerprints;
  return {
    functionCount: graph?.functions.length ?? 0,
    edgeCount: graph?.edges.length ?? 0,
    lastFault: d.lastFault,
    lastMutationId: d.lastMutation?.mutationId ?? null,
    findingCount: findings.length,
    lastDiff: d.lastDiff,
    targetFunction: d.targetFunction,
    fingerprints: d.fingerprints,
    rollbackVerified: before === null || afterRollback === null ? null : afterRollback === before,
  };
}
