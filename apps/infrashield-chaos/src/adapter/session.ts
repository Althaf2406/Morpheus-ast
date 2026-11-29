/**
 * apps/infrashield-chaos/src/adapter/session.ts
 *
 * Repository loading and analysis state shared by the adapter (sample and user-loaded
 * repositories, in-memory Virtual_Copy). The engine is injected; core is imported via contracts only.
 */
import type {
  MorpheusASTEngine, TopologyGraph, FaultInjectionResult, BlastRadiusResult, SecurityScanResult, ParseRequest,
  VirtualFile, CandidateFile, LoadResult, RepositoryRef,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";
import { failure, NO_FILES_MESSAGE, NO_FUNCTIONS_MESSAGE } from "../loadRepository.js";
import { buildCityLayout } from "./cityLayout.js";
import { AdapterError } from "./errors.js";
import { loadSuccess, parseForLoad, replaceSources } from "./loadFlow.js";
import { captureState, EMPTY_DERIVED, restoreSources, type AdapterSnapshot, type DerivedState } from "./stateSnapshot.js";
import type { CyberCityLayout, LoadOutcome } from "./types.js";

export class AdapterSession {
  protected engine: MorpheusASTEngine;
  protected currentGraph: TopologyGraph | null = null;
  protected currentFindings: SecurityScanResult[] = [];
  /** Fault, patch and mutation state; replaced as a whole, cleared with EMPTY_DERIVED. */
  protected derived: DerivedState = EMPTY_DERIVED;
  protected readonly sources = new Map<string, string>();
  /** In-memory Virtual_Copy; mutations never touch the file system. */
  protected readonly virtualSources = new Map<string, string>();
  /** The healthy sample as first loaded, restored by reset(). */
  protected healthySnapshot: readonly VirtualFile[] = [];
  protected loadedActive = false; // true while a user-loaded repository (not the sample) is active

  constructor(engine: MorpheusASTEngine) {
    this.engine = engine;
  }

  async loadRepository(filePaths: readonly string[]): Promise<CyberCityLayout> {
    await this.analyze({ filePaths, includeSourceText: true });
    return this.buildCityLayout(null, null);
  }

  /** Loads the pre-loaded sample repository: no upload, login or file system needed. */
  async loadSampleRepository(): Promise<CyberCityLayout> {
    this.healthySnapshot = this.engine.getSampleRepository().files;
    replaceSources(this.virtualSources, this.healthySnapshot);
    await this.reanalyzeVirtual();
    return this.buildCityLayout(null, null);
  }

  /** Restores the healthy sample and clears the fault, patch and mutation state. */
  async reset(): Promise<CyberCityLayout> {
    replaceSources(this.virtualSources, this.healthySnapshot);
    await this.reanalyzeVirtual();
    this.derived = EMPTY_DERIVED;
    return this.buildCityLayout(null, null);
  }

  /** Replaces the active repository with the eligible files among the candidates. */
  async loadFromCandidates(candidates: readonly CandidateFile[]): Promise<LoadOutcome> {
    return this.applyLoad(this.engine.loadCode(candidates));
  }

  /** Loads a public GitHub repository ("owner/name" or URL). No token is used or stored. */
  async loadFromGitHub(refText: string, fetchFn: typeof fetch = globalThis.fetch.bind(globalThis)): Promise<LoadOutcome> {
    const fetched = await this.engine.fetchGitHubRepository(refText, fetchFn);
    return fetched.ok ? this.applyLoad(fetched.result) : failure(fetched.error.message);
  }

  /** Parses "owner/name" or a GitHub URL; null when the value is not a repository reference. */
  parseRepositoryRef(value: string): RepositoryRef | null {
    return this.engine.parseRepositoryRef(value);
  }

  /** Returns to the sample repository and clears all fault, patch and mutation state. */
  async backToSample(): Promise<CyberCityLayout> {
    this.loadedActive = false;
    const layout = await this.loadSampleRepository();
    this.derived = EMPTY_DERIVED;
    return layout;
  }

  isLoadedRepositoryActive(): boolean {
    return this.loadedActive;
  }

  /** The current text of a file in the Virtual_Copy, or undefined when the file is not loaded. */
  getSourceText(filePath: string): string | undefined {
    return this.virtualSources.get(filePath);
  }

  /** The City_Layout of the current analysis, including any active fault. */
  getLayout(): CyberCityLayout {
    this.requireGraph();
    return this.buildCityLayout(this.derived.lastFault, null);
  }

  protected buildCityLayout(fault: FaultInjectionResult | null, blastRadius: BlastRadiusResult | null): CyberCityLayout {
    return buildCityLayout(this.currentGraph!, this.currentFindings, fault, blastRadius);
  }

  protected async analyze(request: ParseRequest): Promise<void> {
    const parseResult = await this.engine.parseSourceFiles(request);
    this.currentGraph = await this.engine.buildTopologyGraph(parseResult.files);
    this.currentFindings = [...(await this.engine.runSecurityScan(parseResult.files))];

    this.sources.clear();
    for (const file of parseResult.files) {
      if (file.sourceText.length > 0) this.sources.set(file.filePath, file.sourceText);
    }
    this.derived = { ...this.derived, lastFault: null, lastPatch: null };
  }

  protected async reanalyzeVirtual(): Promise<void> {
    const virtualFiles = [...this.virtualSources].map(([filePath, sourceText]) => ({ filePath, sourceText }));
    await this.analyze({ filePaths: [], virtualFiles, includeSourceText: true });
  }

  /** Swaps in a LoadResult; any failure restores the previous repository untouched. */
  private async applyLoad(result: LoadResult): Promise<LoadOutcome> {
    if (result.files.length === 0) return failure(NO_FILES_MESSAGE);

    const { kept, parseSkipped } = await parseForLoad(this.engine, result.files);
    const snapshot = captureState(this.virtualSources, this.sources, this.currentGraph, this.currentFindings, this.derived);
    try {
      replaceSources(this.virtualSources, kept);
      if (kept.length > 0) await this.reanalyzeVirtual();
      if ((this.currentGraph?.functions.length ?? 0) === 0 || kept.length === 0) {
        this.restoreState(snapshot);
        return failure(NO_FUNCTIONS_MESSAGE);
      }
    } catch (error) {
      this.restoreState(snapshot);
      throw error;
    }

    this.healthySnapshot = kept;
    this.loadedActive = true;
    this.derived = EMPTY_DERIVED;
    return loadSuccess(this.buildCityLayout(null, null), kept, [...result.skipped, ...parseSkipped], this.currentFindings.length);
  }

  private restoreState(s: AdapterSnapshot): void {
    restoreSources(s, this.virtualSources, this.sources);
    this.currentGraph = s.graph;
    this.currentFindings = s.findings;
    this.derived = s.derived;
  }

  protected requireGraph(): void {
    if (this.currentGraph == null) throw new AdapterError("No repository loaded. Call loadRepository() first.");
  }
}
