/**
 * apps/necro-compiler-game/src/adapter.ts
 *
 * NECRO-COMPILER — Core Engine Adapter. The ONLY connection between the UI layer and
 * packages/morpheus-ast-core. Types come from contracts.ts; the only value import is createEngine
 * from core src/index.ts (composition root). Loading state lives in ./adapter/session.ts and the
 * pure helpers in ./adapter/.
 *
 * Governance: .kiro/steering/00-skeleton-isolation.md (inclusion: always)
 */

import type {
  BedrockPatchSuggestion,
  ExternalScanReport,
  MutationRequest,
  MutationResult,
  RollbackRecord,
  SecurityScanResult,
} from "../../../packages/morpheus-ast-core/src/contracts.js";
import { createEngine } from "../../../packages/morpheus-ast-core/src/index.js";
import { NecroAdapterError } from "./adapter/errors.js";
import { recordInspection } from "./adapter/inspection.js";
import { AdapterSession } from "./adapter/session.js";
import { applySpell } from "./adapter/spellCasting.js";
import { requestSpellHint } from "./adapter/spellHint.js";
import { functionNameAt } from "./adapter/spellPlanning.js";
import type { DungeonLayout, DungeonTelemetry } from "./adapter/types.js";

export { NecroAdapterError };
export type { LoadOutcome } from "./engine/loadFlow.js";
export type {
  DiffHunk, DiffLine, MutationDiff, CandidateFile, LoadSummary, SkippedFile, RepositoryRef,
} from "../../../packages/morpheus-ast-core/src/contracts.js";
export type {
  RoomSize, EntityType, DungeonRoom, DungeonEntity, DungeonCorridor, DungeonLayout, DungeonTelemetry, SourceFingerprints,
} from "./adapter/types.js";

export class NecroCompilerAdapter extends AdapterSession {
  // ─── Spell casting (surgical mutation) ───────────────────────────

  /**
   * Casts a spell. When every splice targets a file held in memory (the pre-loaded
   * sample), the mutation is applied in memory and the dungeon is re-analysed so
   * buildDungeonLayout() reflects it. Otherwise the splices are applied to files on disk.
   */
  async castSpell(request: MutationRequest): Promise<MutationResult> {
    // Located before the cast: re-analysis replaces the graph.
    const target = functionNameAt(this.currentGraph, request);
    const mutation = await applySpell(this.engine, this.virtualSources, request, () => this.reanalyzeVirtual());
    const { lastDiff, targetFunction, fingerprints } = await recordInspection(this.engine, mutation, target);
    this.lastDiff = lastDiff;
    this.targetFunction = targetFunction;
    this.fingerprints = fingerprints;
    this.lastMutation = mutation;
    this.lastRollback = false;
    return mutation;
  }

  async rollbackLastSpell(): Promise<void> {
    if (this.lastMutation == null) {
      throw new NecroAdapterError("rollbackLastSpell: no spell to undo.");
    }
    const { rollbackRecord, filePath, mutatedSource } = this.lastMutation;
    await this.rollbackRecord(rollbackRecord);
    const restored =
      this.virtualSources.get(filePath) ?? this.engine.rollbackMutationText(mutatedSource, rollbackRecord);
    this.fingerprints = { ...this.fingerprints, afterRollback: await this.engine.fingerprintText(restored) };
    this.lastRollback = true;
    this.lastMutation = null;
  }

  /** Restores a file from its record: in memory for sample files, on disk otherwise. */
  async rollbackRecord(record: RollbackRecord): Promise<void> {
    const current = this.virtualSources.get(record.filePath);
    if (current === undefined) {
      await this.engine.rollbackMutation(record);
      return;
    }
    this.virtualSources.set(record.filePath, this.engine.rollbackMutationText(current, record));
    await this.reanalyzeVirtual();
  }

  // ─── AI spell advisor ────────────────────────────────────────────────────

  /**
   * Asks the AI advisor how to destroy an entity. The advisor sees the real source of the
   * entity's function. After a spell cast on a disk repository, call loadRepository again so
   * the text sent to the advisor is current.
   */
  async getSpellHint(entityId: string, layout: DungeonLayout): Promise<BedrockPatchSuggestion> {
    this.requireGraph();
    this.lastAISuggestion = await requestSpellHint(this.engine, this.currentGraph!, this.analyzedSources, entityId, layout);
    return this.lastAISuggestion;
  }

  // --- External scanner reports ------------------------------------------

  /** Adds normalised SonarQube, Snyk, AWS Security Analyzer and Aikido findings as new entities. */
  ingestExternalFindings(report: ExternalScanReport): DungeonLayout {
    this.requireGraph();
    this.currentFindings = [
      ...this.currentFindings,
      ...this.engine.ingestExternalFindings(report, this.currentGraph!),
    ];
    return this.buildDungeonLayout();
  }

  /** Read-only view of the active repository's engine findings (2D fallback list). */
  getFindings(): readonly SecurityScanResult[] {
    return this.currentFindings;
  }
  // ─── Live Engine Inspector telemetry ─────────────────────────────────────

  getTelemetry(): DungeonTelemetry {
    const layout = this.currentGraph != null ? this.buildDungeonLayout() : null;
    return {
      roomCount: layout?.rooms.length ?? 0,
      entityCount: layout?.totalEntities ?? 0,
      lastSpellCast: this.lastMutation,
      lastSpellRollback: this.lastRollback,
      activeAISuggestion: this.lastAISuggestion,
      lastDiff: this.lastDiff,
      targetFunction: this.targetFunction,
      fingerprints: this.fingerprints,
      rollbackVerified:
        this.fingerprints.afterRollback === null || this.fingerprints.before === null
          ? null
          : this.fingerprints.afterRollback === this.fingerprints.before,
    };
  }
}

/** Composition root: builds the adapter on top of the real core engine. */
export function createNecroAdapter(): NecroCompilerAdapter {
  return new NecroCompilerAdapter(createEngine());
}
