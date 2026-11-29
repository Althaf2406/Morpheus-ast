/**
 * apps/infrashield-chaos/src/adapter/stateSnapshot.ts
 *
 * The fault, patch and mutation state of the adapter as one value, plus capture and
 * restore of everything a failed load must leave untouched.
 */
import type {
  BedrockPatchSuggestion,
  FaultInjectionResult,
  MutationDiff,
  MutationResult,
  SecurityScanResult,
  TopologyGraph,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";
import { NO_FINGERPRINTS, type SourceFingerprints } from "./types.js";

/** Fault, patch and mutation state (selection lives in the UI). */
export interface DerivedState {
  readonly lastFault: FaultInjectionResult | null;
  readonly lastPatch: BedrockPatchSuggestion | null;
  readonly lastMutation: MutationResult | null;
  readonly lastDiff: MutationDiff | null;
  readonly targetFunction: string | null;
  readonly fingerprints: SourceFingerprints;
  /** The fault and patch active when the last mutation was applied, brought back by rollback. */
  readonly preMutation: { readonly fault: FaultInjectionResult; readonly patch: BedrockPatchSuggestion | null } | null;
}

/** The state after clearing the fault, patch and mutation. */
export const EMPTY_DERIVED: DerivedState = {
  lastFault: null,
  lastPatch: null,
  lastMutation: null,
  lastDiff: null,
  targetFunction: null,
  fingerprints: NO_FINGERPRINTS,
  preMutation: null,
};

export interface AdapterSnapshot {
  readonly virtualSources: readonly (readonly [string, string])[];
  readonly sources: readonly (readonly [string, string])[];
  readonly graph: TopologyGraph | null;
  readonly findings: SecurityScanResult[];
  readonly derived: DerivedState;
}

export function captureState(
  virtualSources: ReadonlyMap<string, string>,
  sources: ReadonlyMap<string, string>,
  graph: TopologyGraph | null,
  findings: SecurityScanResult[],
  derived: DerivedState
): AdapterSnapshot {
  return { virtualSources: [...virtualSources], sources: [...sources], graph, findings, derived };
}

/** Refills the two source maps from a snapshot. */
export function restoreSources(s: AdapterSnapshot, virtualSources: Map<string, string>, sources: Map<string, string>): void {
  replaceEntries(virtualSources, s.virtualSources);
  replaceEntries(sources, s.sources);
}

function replaceEntries(map: Map<string, string>, entries: Iterable<readonly [string, string]>): void {
  map.clear();
  for (const [path, text] of entries) map.set(path, text);
}
