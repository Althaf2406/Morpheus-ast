/** The four categories of fault that can be injected into a function node. */
export type FaultType =
  | "LATENCY"
  | "NETWORK_FAILURE"
  | "EXTREME_PAYLOAD"
  | "UNCAUGHT_EXCEPTION";

/** Input to the fault injector. */
export interface FaultInjectionRequest {
  readonly targetFunctionId: string;
  readonly faultType: FaultType;
  /** Multiplier for payload size (used for EXTREME_PAYLOAD). Default 10. */
  readonly payloadMultiplier?: number;
  /** Simulated latency in milliseconds (used for LATENCY). Default 5000. */
  readonly latencyMs?: number;
}

/** A single step in a cascading failure propagation path. */
export interface CascadeStep {
  readonly functionId: string;
  readonly reason: "NO_TRY_CATCH" | "NO_FALLBACK" | "TAINT_PROPAGATION";
  readonly depth: number;
}

/** Taint propagation path for prototype pollution or extreme payload analysis. */
export interface TaintPath {
  readonly sourceId: string;
  readonly sinkId: string;
  readonly path: readonly string[];
  readonly taintType: "PROTOTYPE_POLLUTION" | "PAYLOAD_OVERFLOW" | "DATA_FLOW";
}

/** Result of a fault injection and blast-radius computation. */
export interface FaultInjectionResult {
  readonly targetFunctionId: string;
  readonly faultType: FaultType;
  /** Ordered list of affected function IDs (direct + transitive). */
  readonly affectedNodes: readonly string[];
  /** Ordered cascade path from origin to terminal failure point. */
  readonly cascadePath: readonly CascadeStep[];
  /** Taint propagation paths identified during analysis. */
  readonly taintPaths: readonly TaintPath[];
  /** Betweenness centrality score of the target node (0–1). */
  readonly centralityScore: number;
  /** Blast-radius score: ratio of affected nodes to total nodes (0–1). */
  readonly blastRadiusScore: number;
  readonly durationMs: number;
}

/** Detailed blast-radius result for a given function node. */
export interface BlastRadiusResult {
  readonly functionId: string;
  /** Betweenness centrality rank (1 = highest impact). */
  readonly centralityRank: number;
  /** Betweenness centrality score (0–1). */
  readonly centralityScore: number;
  /** Fraction of total graph nodes reachable from this node (0–1). */
  readonly reachabilityScore: number;
  /** All function IDs reachable from this node. */
  readonly reachableNodes: readonly string[];
  readonly durationMs: number;
}
