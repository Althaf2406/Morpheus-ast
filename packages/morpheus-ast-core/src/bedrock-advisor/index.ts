/**
 * bedrock-advisor/index.ts
 *
 * Amazon Bedrock integration for surgical AST patch suggestions.
 *
 * Trust model: the model's output is untrusted input. It sees only the target function's
 * source, so it returns offsets RELATIVE to that text. The advisor
 *   - takes the file path from the topology graph, never from the model,
 *   - maps relative offsets to file offsets using the function's position in the graph,
 *   - rejects the WHOLE patch if any splice is malformed, out of bounds, overlapping,
 *     or splits a surrogate pair (no splices, confidence 0, reason in the rationale).
 * A non-empty suggestion is therefore always applicable by SurgicalMutator.
 *
 * Governance (.kiro/steering/00-skeleton-isolation.md):
 *   - Zero domain-specific vocabulary
 *   - Zero `any` types
 *   - Zero UI framework imports
 */

import {
  BedrockRuntimeClient,
  InvokeModelWithResponseStreamCommand,
  type InvokeModelWithResponseStreamCommandOutput,
} from "@aws-sdk/client-bedrock-runtime";

import type {
  BedrockPatchRequest,
  BedrockPatchSuggestion,
  FunctionNode,
} from "../contracts.js";
import { buildPrompt } from "./promptBuilder.js";
import { MAX_RATIONALE_CHARS, validate } from "./validation.js";

const DEFAULT_MODEL_ID = "anthropic.claude-3-sonnet-20240229-v1:0";
const DEFAULT_REGION = process.env["AWS_REGION"] ?? "us-east-1";
const MAX_TOKENS = 2048;

interface ClaudeRequestBody {
  anthropic_version: string;
  max_tokens: number;
  messages: { role: "user" | "assistant"; content: string }[];
}

/** The only client capability the advisor needs; lets tests inject a stub instead of calling AWS. */
export interface BedrockStreamClient {
  send(
    command: InvokeModelWithResponseStreamCommand
  ): Promise<InvokeModelWithResponseStreamCommandOutput>;
}

export class BedrockAdvisorError extends Error {
  readonly cause: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "BedrockAdvisorError";
    this.cause = cause;
  }
}

export class BedrockAdvisor {
  private readonly client: BedrockStreamClient;
  private readonly modelId: string;

  constructor(options?: { region?: string; modelId?: string; client?: BedrockStreamClient }) {
    this.client =
      options?.client ?? new BedrockRuntimeClient({ region: options?.region ?? DEFAULT_REGION });
    this.modelId = options?.modelId ?? DEFAULT_MODEL_ID;
  }

  /**
   * Asks the model for a patch and returns a validated suggestion.
   * Throws BedrockAdvisorError for an invalid request or a failed call. A bad model
   * response does not throw: it yields a suggestion with no splices and confidence 0.
   */
  async generatePatch(request: BedrockPatchRequest): Promise<BedrockPatchSuggestion> {
    const startMs = Date.now();
    const target = this.requireTarget(request);

    const body: ClaudeRequestBody = {
      anthropic_version: "bedrock-2023-05-31",
      max_tokens: MAX_TOKENS,
      messages: [{ role: "user", content: buildPrompt(request) }],
    };

    const text = await this.complete(body);
    const validation = validate(text, target, request.targetFunctionSource);

    return {
      mutationId: `bedrock-${startMs}-${Math.random().toString(36).slice(2, 9)}`,
      targetFunctionId: target.id,
      suggestedSplices: validation.ok ? validation.splices : [],
      rationale: validation.ok
        ? validation.rationale
        : `Patch rejected: ${validation.reason}. ${validation.rationale}`.trim().slice(0, MAX_RATIONALE_CHARS),
      confidence: validation.ok ? validation.confidence : 0,
      modelId: this.modelId,
      durationMs: Date.now() - startMs,
    };
  }

  private requireTarget(request: BedrockPatchRequest): FunctionNode {
    const id = request.faultResult.targetFunctionId;
    const fn = request.topologyGraph.functions.find((f) => f.id === id);
    if (fn === undefined) {
      throw new BedrockAdvisorError(`Target function "${id}" is not in the topology graph.`);
    }
    const source = request.targetFunctionSource;
    if (source.length === 0) {
      throw new BedrockAdvisorError("targetFunctionSource is empty; the model has nothing to patch.");
    }
    if (fn.range.endIndex - fn.range.startIndex !== source.length) {
      throw new BedrockAdvisorError(
        `targetFunctionSource (${source.length} chars) does not match the function range ` +
          `(${fn.range.endIndex - fn.range.startIndex} chars); offsets could not be mapped safely.`
      );
    }
    return fn;
  }

  private async complete(body: ClaudeRequestBody): Promise<string> {
    let fullText = "";
    try {
      const command = new InvokeModelWithResponseStreamCommand({
        modelId: this.modelId,
        contentType: "application/json",
        accept: "application/json",
        body: JSON.stringify(body),
      });
      const response = await this.client.send(command);
      if (response.body == null) {
        throw new Error("empty response body from model");
      }
      for await (const event of response.body) {
        if (event.chunk?.bytes != null) {
          const decoded = new TextDecoder().decode(event.chunk.bytes);
          const parsed = JSON.parse(decoded) as { type?: string; delta?: { text?: string } };
          if (parsed.type === "content_block_delta" && typeof parsed.delta?.text === "string") {
            fullText += parsed.delta.text;
          }
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      throw new BedrockAdvisorError(`Bedrock streaming failed: ${message}`, err);
    }
    return fullText;
  }

}
