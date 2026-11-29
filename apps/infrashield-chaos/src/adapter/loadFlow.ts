/**
 * apps/infrashield-chaos/src/adapter/loadFlow.ts
 *
 * The orchestration parts of loading user code: parse and exclude broken files,
 * swap a source map, and describe a successful load.
 */
import type {
  LoadResult,
  MorpheusASTEngine,
  SkippedFile,
  VirtualFile,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";
import { buildSummary, excludeParseErrors } from "../loadRepository.js";
import type { CyberCityLayout, LoadOutcome } from "./types.js";

/** Parses the files of a load result; `kept` are the files without parse errors. */
export async function parseForLoad(
  engine: MorpheusASTEngine,
  files: LoadResult["files"]
): Promise<{ kept: readonly VirtualFile[]; parseSkipped: readonly SkippedFile[] }> {
  const parsed = await engine.parseSourceFiles({ filePaths: [], virtualFiles: files, includeSourceText: true });
  const { kept, skipped } = excludeParseErrors(files, parsed.files);
  return { kept, parseSkipped: skipped };
}

/** Empties a source map and fills it with the given files. */
export function replaceSources(map: Map<string, string>, files: readonly VirtualFile[]): void {
  map.clear();
  for (const file of files) map.set(file.filePath, file.sourceText);
}

export function loadSuccess(
  layout: CyberCityLayout,
  kept: readonly VirtualFile[],
  skipped: readonly SkippedFile[],
  findingsCount: number
): LoadOutcome {
  return { ok: true, layout, summary: buildSummary(kept, skipped), filesAnalyzed: kept.length, findingsCount, skipped };
}
