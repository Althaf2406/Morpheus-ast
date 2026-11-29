/**
 * apps/infrashield-chaos/src/adapter/types.ts
 *
 * UI-facing data shapes of the adapter (domain-specific names live HERE, not in core).
 * Types only, plus the empty fingerprint constant. Imports core through contracts only.
 */
import type {
  BedrockPatchSuggestion,
  BlastRadiusResult,
  CandidateFile,
  DiffHunk,
  DiffLine,
  FaultInjectionResult,
  FaultType,
  LoadSummary,
  MutationDiff,
  RepositoryRef,
  SecurityScanResult,
  SkippedFile,
  SkipReason,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";
import type { LoadOutcomeOf } from "../loadRepository.js";

export type { FaultType, DiffHunk, DiffLine, MutationDiff, CandidateFile, LoadSummary, SkippedFile, SkipReason, RepositoryRef };

/** Result of loading user code: summary data on success, a plain-English message on failure. */
export type LoadOutcome = LoadOutcomeOf<CyberCityLayout>;

/** A function node enriched with Cyber City 3D display metadata. */
export interface CityNode {
  readonly id: string;
  readonly name: string;
  readonly filePath: string;
  /** Cyclomatic complexity — drives building height in the 3D city. */
  readonly complexity: number;
  /** Whether this node is currently faulted. */
  readonly isFaulted: boolean;
  /** Whether this node is in the active blast-radius cascade. */
  readonly isAffected: boolean;
  /** Betweenness centrality score drives road width. */
  readonly centralityScore: number;
}

/** An edge between two city nodes (road/highway). */
export interface CityEdge {
  readonly id: string;
  readonly sourceId: string;
  readonly targetId: string;
  readonly isCyclic: boolean;
  readonly isCascading: boolean;
}

/** Full Cyber City layout passed to Person B's Three.js renderer. */
export interface CyberCityLayout {
  readonly nodes: readonly CityNode[];
  readonly edges: readonly CityEdge[];
  readonly activeBlastRadius: BlastRadiusResult | null;
  readonly activeFault: FaultInjectionResult | null;
  readonly securityFindings: readonly SecurityScanResult[];
}

/** SRE Dashboard telemetry panel data. */
export interface SREDashboardData {
  readonly totalFunctions: number;
  readonly totalEdges: number;
  readonly totalCircularDeps: number;
  readonly avgComplexity: number;
  readonly maxComplexity: number;
  readonly criticalFindings: number;
  readonly highFindings: number;
  readonly lastFault: FaultInjectionResult | null;
  readonly lastPatch: BedrockPatchSuggestion | null;
}

/** SHA-256 hex of the edited file before the mutation, after it, and after rollback. */
export interface SourceFingerprints {
  readonly before: string | null;
  readonly afterMutation: string | null;
  readonly afterRollback: string | null;
}

/** Live Engine Inspector snapshot. */
export interface InspectorTelemetry {
  readonly functionCount: number;
  readonly edgeCount: number;
  readonly lastFault: FaultInjectionResult | null;
  readonly lastMutationId: string | null;
  readonly findingCount: number;
  /** Line diff of the most recent mutation (kept after rollback); null before the first one. */
  readonly lastDiff: MutationDiff | null;
  /** Name of the function the most recent mutation targeted, when it could be located. */
  readonly targetFunction: string | null;
  readonly fingerprints: SourceFingerprints;
  /** True when the text after rollback has the same SHA-256 as before the mutation; null until a rollback. */
  readonly rollbackVerified: boolean | null;
}

export const NO_FINGERPRINTS: SourceFingerprints = { before: null, afterMutation: null, afterRollback: null };
