/**
 * apps/necro-compiler-game/src/adapter/state.ts
 *
 * Mutable analysis and inspector state shared by the adapter classes. Core is imported via contracts only.
 */

import type {
  MorpheusASTEngine,
  TopologyGraph,
  SecurityScanResult,
  MutationResult,
  BedrockPatchSuggestion,
  MutationDiff,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";
import { NecroAdapterError } from "./errors.js";
import { captureSnapshot, restoreSources, type AdapterSnapshot } from "./loadFlow.js";
import { NO_FINGERPRINTS, type SourceFingerprints } from "./types.js";

export class AdapterState {
  protected engine: MorpheusASTEngine;
  protected currentGraph: TopologyGraph | null = null;
  protected currentFindings: SecurityScanResult[] = [];
  protected lastMutation: MutationResult | null = null;
  protected lastRollback = false;
  protected lastAISuggestion: BedrockPatchSuggestion | null = null;
  protected lastDiff: MutationDiff | null = null;
  protected targetFunction: string | null = null;
  protected fingerprints: SourceFingerprints = NO_FINGERPRINTS;
  protected loadedActive = false;
  /** Sources of an in-memory repository (e.g. the pre-loaded sample), keyed by file path. Empty for disk repos. */
  protected readonly virtualSources = new Map<string, string>();
  /** Text of every analysed file (in memory or from disk), for the spell advisor. Refreshed on each analysis. */
  protected readonly analyzedSources = new Map<string, string>();

  constructor(engine: MorpheusASTEngine) {
    this.engine = engine;
  }

  isLoadedRepositoryActive(): boolean {
    return this.loadedActive;
  }

  protected snapshot(): AdapterSnapshot {
    return captureSnapshot(this.virtualSources, this.analyzedSources, this.currentGraph, this.currentFindings, this.loadedActive);
  }

  protected restore(s: AdapterSnapshot): void {
    restoreSources(s, this.virtualSources, this.analyzedSources);
    this.currentGraph = s.graph;
    this.currentFindings = s.findings;
    this.loadedActive = s.loaded;
  }

  /** Clears spell history, advisor suggestion and inspector state on every repository switch. */
  protected resetSession(): void {
    this.lastMutation = null;
    this.lastRollback = false;
    this.lastAISuggestion = null;
    this.lastDiff = null;
    this.targetFunction = null;
    this.fingerprints = NO_FINGERPRINTS;
  }

  /** Current text of an in-memory file (for diffs in the Live Engine Inspector), or undefined. */
  getSourceText(filePath: string): string | undefined {
    return this.virtualSources.get(filePath);
  }

  protected requireGraph(): void {
    if (this.currentGraph == null) {
      throw new NecroAdapterError("No repository loaded. Call loadRepository() first.");
    }
  }
}
