import type { FaultInjectionResult } from "./blastRadius.js";
import type { SpliceRange } from "./mutator.js";
import type { TopologyGraph } from "./topology.js";

/** Input to the Bedrock patch advisor. */
export interface BedrockPatchRequest {
  readonly faultResult: FaultInjectionResult;
  readonly topologyGraph: TopologyGraph;
  /** Source text of the target function for in-context analysis. */
  readonly targetFunctionSource: string;
}

/** A single AI-suggested surgical patch from Amazon Bedrock. */
export interface BedrockPatchSuggestion {
  readonly mutationId: string;
  readonly targetFunctionId: string;
  /** Ordered list of splice operations the AI recommends. */
  readonly suggestedSplices: readonly SpliceRange[];
  /** Natural-language explanation of the patch rationale. */
  readonly rationale: string;
  /** Confidence score from the model (0–1). */
  readonly confidence: number;
  readonly modelId: string;
  readonly durationMs: number;
}
