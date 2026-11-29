/**
 * Shared helper for the var-declaration property tests.
 */
import { engine } from "./scan-helpers.js";
import type { FunctionNode, SecurityScanResult } from "../../../src/contracts.js";

/** Parses `source` and returns function `target` plus its VAR_DECLARATION findings. */
export async function analyseTarget(
  source: string
): Promise<{ fn: FunctionNode; findings: SecurityScanResult[] }> {
  const parsed = await engine.parseSourceFiles({
    filePaths: [],
    virtualFiles: [{ filePath: "a.ts", sourceText: source }],
    includeSourceText: true,
  });
  const graph = await engine.buildTopologyGraph(parsed.files);
  const fn = graph.functions.find((candidate) => candidate.name === "target");
  if (fn === undefined) throw new Error("function target not found");
  const findings = (await engine.runSecurityScan(parsed.files)).filter(
    (finding) =>
      finding.category === "VAR_DECLARATION" &&
      finding.range.startIndex >= fn.range.startIndex &&
      finding.range.endIndex <= fn.range.endIndex
  );
  return { fn, findings };
}
