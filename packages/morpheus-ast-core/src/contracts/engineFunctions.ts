import type { BedrockPatchRequest, BedrockPatchSuggestion } from "./bedrockAdvisor.js";
import type { BlastRadiusResult, FaultInjectionRequest, FaultInjectionResult } from "./blastRadius.js";
import type { BugfixSpec } from "./bugfix.js";
import type { MutationRequest, MutationResult, RollbackRecord } from "./mutator.js";
import type { ParsedFile, ParseRequest, ParseResult } from "./parser.js";
import type { SecurityScanResult } from "./security.js";
import type { TopologyGraph } from "./topology.js";

/**
 * Parses source files and returns structured parse results.
 * Caller must NOT retain Tree-sitter tree objects — the engine handles cleanup.
 */
export type ParseSourceFiles = (request: ParseRequest) => Promise<ParseResult>;

/** Builds a 3D spatial topology graph from parsed source files. */
export type BuildTopologyGraph = (parsedFiles: readonly ParsedFile[]) => Promise<TopologyGraph>;

/**
 * Computes blast-radius metrics for a single function node.
 * Does NOT inject a fault — pure analysis only.
 */
export type ComputeBlastRadius = (
  functionId: string,
  graph: TopologyGraph
) => Promise<BlastRadiusResult>;

/**
 * Injects a fault into the topology graph and computes the cascading failure path.
 * Does NOT mutate source files.
 */
export type InjectFault = (
  request: FaultInjectionRequest,
  graph: TopologyGraph
) => Promise<FaultInjectionResult>;

/**
 * Applies a surgical line-range AST splice batch to a source file.
 * Returns a MutationResult including the RollbackRecord.
 */
export type ApplySurgicalMutation = (request: MutationRequest) => Promise<MutationResult>;

/**
 * Rolls back a previously applied mutation using its RollbackRecord,
 * restoring the source file to byte-for-byte original state.
 */
export type RollbackMutation = (record: RollbackRecord) => Promise<void>;

/**
 * Calls Amazon Bedrock to synthesize a surgical AST patch suggestion
 * for the given fault injection result.
 */
export type GenerateBedrockPatch = (
  request: BedrockPatchRequest
) => Promise<BedrockPatchSuggestion>;

/**
 * Generates a Kiro-compliant bugfix.md document from a fault injection result
 * and an optional Bedrock patch suggestion.
 */
export type GenerateBugfixSpec = (
  faultResult: FaultInjectionResult,
  graph: TopologyGraph,
  patch?: BedrockPatchSuggestion
) => BugfixSpec;

/**
 * Runs static analysis and security scanning on the parsed files,
 * returning structured findings compatible with SonarQube, Snyk, Aikido,
 * and AWS Security Analyzer output formats.
 */
export type RunSecurityScan = (
  parsedFiles: readonly ParsedFile[]
) => Promise<readonly SecurityScanResult[]>;
