import type { MorpheusASTEngine } from "morpheus-ast-core";
import { ansi } from "../style/color.js";
import { PLAIN_STYLE, renderHunk } from "./diffRender.js";
import type { DiffStyle } from "./diffRender.js";
import type { FileFix } from "./planAll.js";

export const NO_FIXES_MESSAGE = "No deterministic fixes are available.";

/**
 * Renders a unified diff for every fix, entirely in memory. No file-system
 * handle is accepted, so nothing on disk can change. `fixCount` is the number
 * of files `--write` would modify.
 */
export function renderDryRun(
  fixes: readonly FileFix[],
  sourceByPath: ReadonlyMap<string, string>,
  engine: MorpheusASTEngine,
  style: DiffStyle = PLAIN_STYLE
): { text: string; fixCount: number } {
  if (fixes.length === 0) return { text: NO_FIXES_MESSAGE, fixCount: 0 };
  const out: string[] = [];
  let fixCount = 0;
  for (const fix of fixes) {
    const source = sourceByPath.get(fix.filePath);
    if (source === undefined) continue;
    try {
      const { mutatedSource, rollbackRecord } = engine.applyMutationToText(
        source,
        fix.plan.splices
      );
      const diff = engine.computeMutationDiff(rollbackRecord, mutatedSource);
      if (diff.hunks.length === 0) continue;
      out.push(ansi("1", `--- a/${fix.filePath}`, style.color), ansi("1", `+++ b/${fix.filePath}`, style.color));
      for (const hunk of diff.hunks) out.push(...renderHunk(hunk, style));
      fixCount += 1;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      out.push(`# ${fix.filePath}: fix cannot be applied (${reason})`);
    }
  }
  if (fixCount === 0 && out.length === 0) return { text: NO_FIXES_MESSAGE, fixCount: 0 };
  out.push("", `${fixCount} fix(es) would be applied with --write.`);
  return { text: out.join("\n"), fixCount };
}
