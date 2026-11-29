import type { MorpheusASTEngine, SecurityScanResult, SpliceRange } from "morpheus-ast-core";
import type { FileFix } from "./planAll.js";

/** Upper bound on re-plan rounds, so a fix that keeps producing findings cannot loop forever. */
export const MAX_FIX_ITERATIONS = 50;

export interface IterativePlanOptions {
  /** Keeps only findings of this category; null keeps all. */
  readonly rule: string | null;
  readonly maxIterations?: number;
}

/**
 * Plans fixes one at a time. Each round re-parses and re-scans the current text of every file,
 * then applies at most one fix per file, so a later plan is always computed against text that
 * already contains the earlier fixes. Stops when no file changes or after the iteration cap.
 *
 * Nothing is written here. The result holds, per changed file, one splice that turns the original
 * text into the final text, so the caller's stale check, diff and rollback work on a single batch.
 */
export async function planFixesIteratively(
  sourceByPath: ReadonlyMap<string, string>,
  engine: MorpheusASTEngine,
  options: IterativePlanOptions
): Promise<readonly FileFix[]> {
  const cap = options.maxIterations ?? MAX_FIX_ITERATIONS;
  const current = new Map(sourceByPath);
  for (let round = 0; round < cap; round += 1) {
    const parsed = await engine.parseSourceFiles({
      filePaths: [],
      virtualFiles: [...current].map(([filePath, sourceText]) => ({ filePath, sourceText })),
      includeSourceText: true,
    });
    const scanned = await engine.runSecurityScan(parsed.files);
    const findings = options.rule === null ? scanned : scanned.filter((f) => f.category === options.rule);
    const byFile = new Map<string, SecurityScanResult[]>();
    for (const finding of findings) {
      const list = byFile.get(finding.filePath) ?? [];
      list.push(finding);
      byFile.set(finding.filePath, list);
    }
    let progressed = false;
    for (const [filePath, list] of byFile) {
      const text = current.get(filePath);
      if (text === undefined) continue;
      const next = firstApplicableFix(list, text, engine);
      if (next !== null) {
        current.set(filePath, next);
        progressed = true;
      }
    }
    if (!progressed) break;
  }
  const fixes: FileFix[] = [];
  for (const filePath of [...current.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) {
    const before = sourceByPath.get(filePath);
    const after = current.get(filePath);
    if (before === undefined || after === undefined || before === after) continue;
    fixes.push({ filePath, plan: { splices: [spanSplice(filePath, before, after)] } });
  }
  return fixes;
}

/** The first finding whose plan applies and changes the text; returns the new text or null. */
function firstApplicableFix(
  findings: readonly SecurityScanResult[],
  text: string,
  engine: MorpheusASTEngine
): string | null {
  for (const finding of findings) {
    try {
      const plan = engine.planRemediation(finding, text);
      if (plan === null) continue;
      const { mutatedSource } = engine.applyMutationToText(text, plan.splices);
      if (mutatedSource !== text) return mutatedSource;
    } catch {
      // This plan cannot be applied; try the next finding.
    }
  }
  return null;
}

/** One splice covering only the span in which `before` and `after` differ. */
function spanSplice(filePath: string, before: string, after: string): SpliceRange {
  let head = 0;
  const limit = Math.min(before.length, after.length);
  while (head < limit && before.charCodeAt(head) === after.charCodeAt(head)) head += 1;
  let tail = 0;
  while (
    tail < limit - head &&
    before.charCodeAt(before.length - 1 - tail) === after.charCodeAt(after.length - 1 - tail)
  ) {
    tail += 1;
  }
  return {
    filePath,
    startIndex: head,
    endIndex: before.length - tail,
    replacement: after.slice(head, after.length - tail),
    description: "Combined result of the sequential fixes",
  };
}
