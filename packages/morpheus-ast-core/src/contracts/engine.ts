import type { GenerateBedrockPatch, ApplySurgicalMutation, BuildTopologyGraph, ComputeBlastRadius, GenerateBugfixSpec, InjectFault, ParseSourceFiles, RollbackMutation, RunSecurityScan } from "./engineFunctions.js";
import type { ComputeMutationDiff, FingerprintText } from "./diff.js";
import type { IngestExternalFindings } from "./externalScanners.js";
import type { FetchGitHubRepository, ParseRepositoryRef } from "./github.js";
import type { LoadCode } from "./loader.js";
import type { ApplyMutationToText, RollbackMutationText } from "./mutator.js";
import type { GetSampleRepository } from "./parser.js";
import type { PlanRemediation } from "./remediation.js";
import type { GenerateBugfixMarkdown } from "./security.js";

/** The complete public API surface of morpheus-ast-core, as consumed by both apps. */
export interface MorpheusASTEngine {
  readonly computeMutationDiff: ComputeMutationDiff;
  readonly fingerprintText: FingerprintText;
  readonly generateBugfixMarkdown: GenerateBugfixMarkdown;
  readonly ingestExternalFindings: IngestExternalFindings;
  readonly getSampleRepository: GetSampleRepository;
  readonly applyMutationToText: ApplyMutationToText;
  readonly rollbackMutationText: RollbackMutationText;
  readonly parseSourceFiles: ParseSourceFiles;
  readonly buildTopologyGraph: BuildTopologyGraph;
  readonly computeBlastRadius: ComputeBlastRadius;
  readonly injectFault: InjectFault;
  readonly applySurgicalMutation: ApplySurgicalMutation;
  readonly rollbackMutation: RollbackMutation;
  readonly generateBedrockPatch: GenerateBedrockPatch;
  readonly generateBugfixSpec: GenerateBugfixSpec;
  readonly runSecurityScan: RunSecurityScan;
  readonly planRemediation: PlanRemediation;
  readonly loadCode: LoadCode;
  readonly fetchGitHubRepository: FetchGitHubRepository;
  readonly parseRepositoryRef: ParseRepositoryRef;
}
