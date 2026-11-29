import { writeFile as fsWriteFile } from "node:fs/promises";
import type {
  FaultInjectionResult,
  MorpheusASTEngine,
  SecurityScanResult,
  TopologyGraph,
} from "morpheus-ast-core";
import { CliUsageError } from "../cli/errors.js";
import { idMatches } from "../scan/labels.js";
import { runScan } from "../scan/runScan.js";
import type { RunScanOptions } from "../scan/runScan.js";
import type { ScanTarget } from "../target/classify.js";

export type WriteText = (path: string, text: string) => Promise<void>;

/**
 * Returns the finding whose id equals `findingId`, or the only finding whose id (or its
 * table form) starts with it. Fails naming the id when nothing matches or several do.
 */
export function selectFinding(
  findings: readonly SecurityScanResult[],
  findingId: string,
): SecurityScanResult {
  const exact = findings.find((f) => f.findingId === findingId);
  if (exact !== undefined) return exact;
  const matches = findings.filter((f) => idMatches(f.findingId, findingId));
  const ids = [...new Set(matches.map((f) => f.findingId))];
  const [first] = matches;
  if (first === undefined) {
    throw new CliUsageError(`No finding with id "${findingId}" was found.`);
  }
  if (ids.length > 1) {
    throw new CliUsageError(`Finding id "${findingId}" is ambiguous: it matches ${ids.join(", ")}.`);
  }
  return first;
}
/** Fault result for a finding that has no owning function: nothing is affected. */
function standInFault(finding: SecurityScanResult): FaultInjectionResult {
  return {
    targetFunctionId: finding.filePath,
    faultType: "UNCAUGHT_EXCEPTION",
    affectedNodes: [],
    cascadePath: [],
    taintPaths: [],
    centralityScore: 0,
    blastRadiusScore: 0,
    durationMs: 0,
  };
}

async function faultFor(
  engine: MorpheusASTEngine,
  finding: SecurityScanResult,
  graph: TopologyGraph,
): Promise<FaultInjectionResult> {
  if (finding.functionId === null) return standInFault(finding);
  return engine.injectFault(
    { targetFunctionId: finding.functionId, faultType: "UNCAUGHT_EXCEPTION" },
    graph,
  );
}

/** Scans the target, renders the bugfix spec for one finding, and writes it to `outputFile`. */
export async function runBugfix(
  findingId: string,
  target: ScanTarget,
  outputFile: string,
  engine: MorpheusASTEngine,
  options: RunScanOptions,
  writeText: WriteText = (path, text) => fsWriteFile(path, text, "utf8"),
): Promise<{ path: string }> {
  const run = await runScan(target, engine, options);
  const finding = selectFinding(run.findings, findingId);
  const fault = await faultFor(engine, finding, run.graph);
  const markdown = engine.generateBugfixMarkdown(engine.generateBugfixSpec(fault, run.graph));
  try {
    await writeText(outputFile, markdown);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new CliUsageError(`Cannot write ${outputFile}: ${reason}`);
  }
  return { path: outputFile };
}
