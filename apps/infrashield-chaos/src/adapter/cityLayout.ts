/**
 * apps/infrashield-chaos/src/adapter/cityLayout.ts
 *
 * Pure transform: topology graph + fault -> Cyber City layout, and the finding that describes a fault.
 */
import type {
  BlastRadiusResult,
  FaultInjectionResult,
  FunctionNode,
  SecurityScanResult,
  TopologyGraph,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";
import type { CityEdge, CityNode, CyberCityLayout } from "./types.js";

export function buildCityLayout(
  graph: TopologyGraph,
  findings: SecurityScanResult[],
  fault: FaultInjectionResult | null,
  blastRadius: BlastRadiusResult | null
): CyberCityLayout {
  const affectedSet = new Set(fault?.affectedNodes ?? []);

  const nodes: CityNode[] = graph.functions.map((fn) => ({
    id: fn.id,
    name: fn.name,
    filePath: fn.filePath,
    complexity: fn.cyclomaticComplexity,
    isFaulted: fault?.targetFunctionId === fn.id,
    isAffected: affectedSet.has(fn.id),
    centralityScore: 0, // Populated lazily by Person B on demand
  }));

  const cascadeSet = new Set(fault?.cascadePath.map((s) => s.functionId) ?? []);

  const edges: CityEdge[] = graph.edges.map((e) => ({
    id: e.id,
    sourceId: e.callerId,
    targetId: e.calleeId,
    isCyclic: e.isCyclic,
    isCascading:
      cascadeSet.has(e.callerId) || cascadeSet.has(e.calleeId),
  }));

  return {
    nodes,
    edges,
    activeBlastRadius: blastRadius,
    activeFault: fault,
    securityFindings: findings,
  };
}

/** The finding that describes a fault, or null when its fault type has no remediation category. */
export function findingForFault(
  findings: readonly SecurityScanResult[],
  fault: FaultInjectionResult,
  fn: FunctionNode
): SecurityScanResult | null {
  if (fault.faultType !== "UNCAUGHT_EXCEPTION") return null;

  const existing = findings.find(
    (f) => f.functionId === fn.id && f.category === "UNCAUGHT_EXCEPTION"
  );
  if (existing !== undefined) return existing;

  return {
    findingId: `fault-${fn.id}`,
    severity: "HIGH",
    category: "UNCAUGHT_EXCEPTION",
    title: `Uncaught exception in ${fn.name}`,
    description: `An injected UNCAUGHT_EXCEPTION fault escapes ${fn.name} without a handler.`,
    filePath: fn.filePath,
    range: fn.range,
    functionId: fn.id,
    sourceScanner: "INTERNAL",
    cweId: null,
    cvssScore: null,
  };
}
