import type {
  MorpheusASTEngine,
  MutationRequest,
  SecurityScanResult,
  SpliceRange,
} from "morpheus-ast-core";

/** One file and the single splice batch that fixes all its fixable findings. */
export interface FileFix {
  readonly filePath: string;
  readonly plan: MutationRequest;
}

function spliceKey(s: SpliceRange): string {
  return JSON.stringify([s.startIndex, s.endIndex, s.replacement]);
}

/**
 * Plans a fix for every finding that has a Remediation_Plan, grouped into one
 * batch per file (ordered by path). Identical splices from different findings
 * are kept once. Overlapping but different splices are left for the engine's
 * mutator to reject. Findings whose source text is unknown are ignored.
 */
export function planAllFixes(
  findings: readonly SecurityScanResult[],
  sourceByPath: ReadonlyMap<string, string>,
  engine: MorpheusASTEngine
): readonly FileFix[] {
  const byFile = new Map<string, Map<string, SpliceRange>>();
  for (const finding of findings) {
    const source = sourceByPath.get(finding.filePath);
    if (source === undefined) continue;
    const plan = engine.planRemediation(finding, source);
    if (plan === null) continue;
    const splices = byFile.get(finding.filePath) ?? new Map<string, SpliceRange>();
    for (const splice of plan.splices) {
      if (!splices.has(spliceKey(splice))) splices.set(spliceKey(splice), splice);
    }
    byFile.set(finding.filePath, splices);
  }
  return [...byFile.keys()]
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .map((filePath) => ({
      filePath,
      plan: { splices: [...(byFile.get(filePath) ?? new Map()).values()] },
    }));
}
