/**
 * apps/infrashield-chaos/src/adapter.ts
 *
 * InfraShield 3D — Core Engine Adapter. The ONLY connection between the UI layer and
 * packages/morpheus-ast-core. Types come from contracts.ts; the only value import is createEngine
 * from core src/index.ts (composition root). Loading state lives in ./adapter/session.ts and the
 * pure helpers in ./adapter/.
 * Governance: .kiro/steering/00-skeleton-isolation.md (inclusion: always)
 */
import type {
  FaultInjectionRequest, BlastRadiusResult, BugfixSpec, MutationRequest, MutationResult, RollbackRecord, ExternalScanReport,
} from "../../../packages/morpheus-ast-core/src/contracts.js";
import { createEngine } from "../../../packages/morpheus-ast-core/src/index.js";
import { AdapterError } from "./adapter/errors.js";
import { recordInspection } from "./adapter/inspection.js";
import { mutateText } from "./adapter/mutation.js";
import { buildBedrockRequest, buildDeterministicPatch, requestAIPatch } from "./adapter/patching.js";
import { buildInspectorTelemetry, buildSREDashboard } from "./adapter/queries.js";
import { AdapterSession } from "./adapter/session.js";
import type { CyberCityLayout, InspectorTelemetry, SREDashboardData } from "./adapter/types.js";

export { AdapterError };
export type {
  FaultType, DiffHunk, DiffLine, MutationDiff, CandidateFile, LoadSummary, SkippedFile, SkipReason, RepositoryRef,
  LoadOutcome, CityNode, CityEdge, CyberCityLayout, SREDashboardData, SourceFingerprints, InspectorTelemetry,
} from "./adapter/types.js";

export class InfraShieldAdapter extends AdapterSession {
  // ─── Fault injection ─────────────────────────────────────────────────────

  async injectFault(request: FaultInjectionRequest): Promise<CyberCityLayout> {
    this.requireGraph();
    const fault = await this.engine.injectFault(request, this.currentGraph!);
    // A new fault supersedes the one a rollback would bring back; the rule-based patch replaces any earlier patch.
    const lastPatch = buildDeterministicPatch(this.engine, this.currentGraph, this.currentFindings, this.virtualSources, this.sources, fault);
    this.derived = { ...this.derived, lastFault: fault, preMutation: null, lastPatch };
    // The AI patch arrives later; the UI can poll getSREDashboard().lastPatch.
    void requestAIPatch(this.engine, buildBedrockRequest(fault, this.currentGraph, this.sources), (patch) => {
      if (this.derived.lastFault === fault) this.derived = { ...this.derived, lastPatch: patch }; // ignore answers for an older fault
    });
    return this.buildCityLayout(fault, null);
  }

  async queryBlastRadius(functionId: string): Promise<BlastRadiusResult> {
    this.requireGraph();
    return this.engine.computeBlastRadius(functionId, this.currentGraph!);
  }

  // ─── Dashboard, inspector and bugfix export ──────────────────────────────

  getSREDashboard(): SREDashboardData {
    return buildSREDashboard(this.currentGraph, this.currentFindings, this.derived);
  }

  getInspectorTelemetry(): InspectorTelemetry {
    return buildInspectorTelemetry(this.currentGraph, this.currentFindings, this.derived);
  }

  generateBugfixSpec(): BugfixSpec {
    const { lastFault, lastPatch } = this.derived;
    if (lastFault == null || this.currentGraph == null) {
      throw new AdapterError("generateBugfixSpec: no active fault injection result. Run injectFault() first.");
    }
    return this.engine.generateBugfixSpec(lastFault, this.currentGraph, lastPatch ?? undefined);
  }

  /** The markdown text of bugfix.md for the last fault simulation. */
  generateBugfixMarkdown(): string {
    return this.engine.generateBugfixMarkdown(this.generateBugfixSpec());
  }

  /** The 1-click export: a file name and content for the UI to offer as a download. */
  generateBugfixFile(): { fileName: string; content: string } {
    return { fileName: "bugfix.md", content: this.generateBugfixMarkdown() };
  }

  /** Adds normalised SonarQube, Snyk, AWS Security Analyzer and Aikido findings to the risk report. */
  ingestExternalFindings(report: ExternalScanReport): CyberCityLayout {
    this.requireGraph();
    this.currentFindings = [...this.currentFindings, ...this.engine.ingestExternalFindings(report, this.currentGraph!)];
    return this.buildCityLayout(this.derived.lastFault, null);
  }

  // ─── Surgical mutation ────────────────────────────────────────────────────

  async applyMutation(request: MutationRequest): Promise<MutationResult> {
    const first = request.splices[0];
    if (first === undefined) throw new AdapterError("applyMutation: request has no splices.");
    const source = this.virtualSources.get(first.filePath);
    if (source === undefined) throw new AdapterError(`applyMutation: no virtual source for ${first.filePath}.`);

    const result = mutateText(this.engine, source, first.filePath, request);
    this.virtualSources.set(first.filePath, result.mutatedSource);
    this.derived = { ...this.derived, lastMutation: result };
    const inspection = await recordInspection(this.engine, this.currentGraph, result, source, first.startIndex);
    const { lastFault, lastPatch } = this.derived;
    this.derived = { ...this.derived, ...inspection, preMutation: lastFault === null ? null : { fault: lastFault, patch: lastPatch } };
    await this.reanalyzeVirtual();
    return result;
  }

  async rollbackLastMutation(): Promise<void> {
    const mutation = this.derived.lastMutation;
    if (mutation == null) throw new AdapterError("rollbackLastMutation: no mutation to roll back.");
    const current = this.virtualSources.get(mutation.filePath);
    if (current === undefined) throw new AdapterError(`rollbackLastMutation: no virtual source for ${mutation.filePath}.`);

    const restored = this.engine.rollbackMutationText(current, mutation.rollbackRecord);
    this.virtualSources.set(mutation.filePath, restored);
    const afterRollback = await this.engine.fingerprintText(restored);
    this.derived = { ...this.derived, fingerprints: { ...this.derived.fingerprints, afterRollback }, lastMutation: null };
    await this.reanalyzeVirtual();
    await this.restoreFaultAfterRollback();
  }

  async rollbackRecord(record: RollbackRecord): Promise<void> {
    await this.engine.rollbackMutation(record);
  }

  /** Re-runs the fault that was active before the rolled-back mutation on the restored source. */
  private async restoreFaultAfterRollback(): Promise<void> {
    const before = this.derived.preMutation;
    this.derived = { ...this.derived, preMutation: null };
    if (before === null) return;
    const lastFault = await this.engine.injectFault(
      { targetFunctionId: before.fault.targetFunctionId, faultType: before.fault.faultType },
      this.currentGraph!
    );
    this.derived = { ...this.derived, lastFault, lastPatch: before.patch };
  }
}

/** Composition root: builds the adapter on top of the real core engine. */
export function createInfraShieldAdapter(): InfraShieldAdapter {
  return new InfraShieldAdapter(createEngine());
}
