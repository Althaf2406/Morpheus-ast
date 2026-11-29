/**
 * apps/necro-compiler-game/src/adapter/session.ts
 *
 * Repository loading and analysis state shared by the adapter (sample and user-loaded
 * repositories, in-memory sources). The engine is injected; core is imported via contracts only.
 */

import type {
  ParseRequest,
  CandidateFile,
  LoadResult,
  RepositoryRef,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";
import {
  NO_FILES_MESSAGE,
  NO_FUNCTIONS_MESSAGE,
  adjustedSummary,
  excludeParseErrors,
  type LoadOutcome,
} from "../engine/loadFlow.js";
import { buildDungeonLayout } from "./dungeonLayout.js";
import { AdapterState } from "./state.js";
import type { DungeonLayout } from "./types.js";

export class AdapterSession extends AdapterState {
  // ─── Repository loading ──────────────────────────────────────────────────

  async loadRepository(filePaths: readonly string[]): Promise<DungeonLayout> {
    this.virtualSources.clear();
    this.loadedActive = false;
    this.resetSession();
    await this.analyze({ filePaths, includeSourceText: true });
    return this.buildDungeonLayout();
  }

  /**
   * Loads the pre-loaded sample repository: no upload, login or file system needed.
   * Spells cast on it are applied in memory (see castSpell).
   */
  async loadSampleRepository(): Promise<DungeonLayout> {
    const sample = this.engine.getSampleRepository();
    this.virtualSources.clear();
    this.loadedActive = false;
    this.resetSession();
    for (const file of sample.files) {
      this.virtualSources.set(file.filePath, file.sourceText);
    }
    await this.reanalyzeVirtual();
    return this.buildDungeonLayout();
  }

  /** Replaces the active repository with the given files. Failure keeps the previous one. */
  async loadFromCandidates(candidates: readonly CandidateFile[]): Promise<LoadOutcome> {
    return this.activate(this.engine.loadCode(candidates));
  }

  /** Fetches a public GitHub repository (`owner/name` or URL) and makes it active. */
  async loadFromGitHub(refText: string, fetchFn: typeof fetch = globalThis.fetch.bind(globalThis)): Promise<LoadOutcome> {
    const fetched = await this.engine.fetchGitHubRepository(refText, fetchFn);
    return fetched.ok ? this.activate(fetched.result) : { ok: false, message: fetched.error.message };
  }

  /** Parses `owner/name` or a GitHub URL; null when the text is not a valid reference. */
  parseRepositoryRef(value: string): RepositoryRef | null {
    return this.engine.parseRepositoryRef(value);
  }

  /** Restores the sample repository and discards the loaded one. */
  backToSample(): Promise<DungeonLayout> {
    return this.loadSampleRepository();
  }

  private async activate(result: LoadResult): Promise<LoadOutcome> {
    if (result.files.length === 0) return { ok: false, message: NO_FILES_MESSAGE };
    const snapshot = this.snapshot();
    try {
      const parsed = await this.engine.parseSourceFiles({ filePaths: [], virtualFiles: result.files, includeSourceText: true });
      const { good, parseErrors } = excludeParseErrors(result.files, parsed.files);
      this.virtualSources.clear();
      for (const file of good) this.virtualSources.set(file.filePath, file.sourceText);
      await this.reanalyzeVirtual();
      if (this.currentGraph === null || this.currentGraph.functions.length === 0) {
        this.restore(snapshot);
        return { ok: false, message: NO_FUNCTIONS_MESSAGE };
      }
      this.resetSession();
      this.loadedActive = true;
      const skipped = [...result.skipped, ...parseErrors];
      const layout = this.buildDungeonLayout();
      return {
        ok: true,
        layout,
        summary: adjustedSummary(good, skipped),
        skipped,
        filesAnalyzed: good.length,
        findingsCount: layout.totalEntities,
      };
    } catch (error) {
      this.restore(snapshot);
      return { ok: false, message: error instanceof Error ? error.message : "The code could not be analysed." };
    }
  }

  buildDungeonLayout(): DungeonLayout {
    this.requireGraph();
    return buildDungeonLayout(this.engine, this.currentGraph!, this.currentFindings, this.analyzedSources);
  }

  protected async reanalyzeVirtual(): Promise<void> {
    const virtualFiles = [...this.virtualSources].map(([filePath, sourceText]) => ({ filePath, sourceText }));
    await this.analyze({ filePaths: [], virtualFiles, includeSourceText: true });
  }

  private async analyze(request: ParseRequest): Promise<void> {
    const parseResult = await this.engine.parseSourceFiles(request);
    this.currentGraph = await this.engine.buildTopologyGraph(parseResult.files);
    this.currentFindings = [...(await this.engine.runSecurityScan(parseResult.files))];

    this.analyzedSources.clear();
    for (const file of parseResult.files) {
      if (file.sourceText.length > 0) this.analyzedSources.set(file.filePath, file.sourceText);
    }
  }
}
