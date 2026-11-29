/**
 * bedrock-advisor/promptBuilder.ts
 *
 * Builds the prompt sent to the model for a patch request.
 */

import type { BedrockPatchRequest } from "../contracts.js";
import { MAX_SPLICES } from "./validation.js";

export function buildPrompt(request: BedrockPatchRequest): string {
  const { faultResult, topologyGraph, targetFunctionSource } = request;
  const blastPct = (faultResult.blastRadiusScore * 100).toFixed(1);

  return `You are a surgical code repair advisor. Analyze the fault and the function below, then reply with one JSON object.

## Fault analysis
- Target function id: ${faultResult.targetFunctionId}
- Fault type: ${faultResult.faultType}
- Blast radius: ${blastPct}% of the graph (${faultResult.affectedNodes.length} affected nodes)
- Centrality score: ${faultResult.centralityScore.toFixed(4)}
- Cascade depth: ${faultResult.cascadePath.length} hops
- Functions in graph: ${topologyGraph.functions.length}

## Target function source
\`\`\`typescript
${targetFunctionSource}
\`\`\`

## Task
Reply with exactly this JSON shape and nothing else:
{
  "splices": [
    { "startIndex": <int>, "endIndex": <int>, "replacement": "<new code>", "description": "<one line>" }
  ],
  "rationale": "<2 to 4 sentences>",
  "confidence": <number from 0 to 1>
}

Rules:
1. Offsets are relative to the start of the function source shown above: 0 is its first character.
   They are 0-based UTF-16 code unit indexes, and endIndex is exclusive. Do not use file offsets.
2. 0 <= startIndex <= endIndex <= ${targetFunctionSource.length}.
3. Splices must not overlap. Use at most ${MAX_SPLICES}.
4. Address only the fault type ${faultResult.faultType}:
   UNCAUGHT_EXCEPTION: wrap the vulnerable call in try/catch.
   NETWORK_FAILURE: add a fallback or retry.
   LATENCY: add a timeout guard.
   EXTREME_PAYLOAD: add input size validation.
5. Keep all code outside the splice ranges exactly as it is.
6. Output only the JSON object.`;
}
