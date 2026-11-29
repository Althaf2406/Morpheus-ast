/**
 * apps/necro-compiler-game/src/adapter/loadFlow.ts
 *
 * Snapshot and restore of the analysis state around a repository switch.
 * (Distinct from ../engine/loadFlow.ts, which holds the UI-facing load helpers.)
 */

import type { TopologyGraph, SecurityScanResult } from "../../../../packages/morpheus-ast-core/src/contracts.js";

/** Everything a failed load must put back. */
export interface AdapterSnapshot {
  readonly sources: Map<string, string>;
  readonly analyzed: Map<string, string>;
  readonly graph: TopologyGraph | null;
  readonly findings: SecurityScanResult[];
  readonly loaded: boolean;
}

export function captureSnapshot(
  virtualSources: ReadonlyMap<string, string>,
  analyzedSources: ReadonlyMap<string, string>,
  graph: TopologyGraph | null,
  findings: SecurityScanResult[],
  loaded: boolean
): AdapterSnapshot {
  return {
    sources: new Map(virtualSources),
    analyzed: new Map(analyzedSources),
    graph,
    findings,
    loaded,
  };
}

/** Refills the two source maps from a snapshot. */
export function restoreSources(
  s: AdapterSnapshot,
  virtualSources: Map<string, string>,
  analyzedSources: Map<string, string>
): void {
  virtualSources.clear();
  s.sources.forEach((text, path) => virtualSources.set(path, text));
  analyzedSources.clear();
  s.analyzed.forEach((text, path) => analyzedSources.set(path, text));
}
