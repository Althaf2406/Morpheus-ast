import type {
  FindingCategory,
  FindingSeverity,
  LoadSummary,
  MorpheusASTEngine,
  SecurityScanResult,
  SkippedFile,
  TopologyGraph,
} from "morpheus-ast-core";
import { loadLocalTarget } from "../loading/localLoader.js";
import { loadRemoteTarget } from "../loading/remoteLoader.js";
import type { ScanTarget } from "../target/classify.js";
import { readEngineIdentity } from "./engineIdentity.js";
import { buildFunctionNames, countBySeverity, findFixable, rankFunctions } from "./scanHelpers.js";

export interface ScanRun {
  readonly engineName: string;
  readonly engineVersion: string;
  readonly summary: LoadSummary;
  readonly skipped: readonly SkippedFile[];
  readonly findings: readonly SecurityScanResult[];
  readonly fixAvailable: ReadonlySet<string>; // findingId set
  readonly functionNames: ReadonlyMap<string, string>; // functionId -> function name
  readonly functionsBySeverityCounts: Readonly<Record<FindingSeverity, number>>;
  readonly topFunctions: readonly {
    functionId: string;
    name: string;
    filePath: string;
    line: number;
    blastRadiusScore: number;
  }[];
  readonly totals: { files: number; functions: number; edges: number; circularDeps: number };
  readonly durationMs: number;
  readonly graph: TopologyGraph;
}

export interface RunScanOptions {
  readonly maxFiles: number;
  readonly githubToken: string | undefined;
  readonly rule?: FindingCategory | null;
}

/** Loads the target, analyses it with the engine, and collects everything the reports need. */
export async function runScan(
  target: ScanTarget,
  engine: MorpheusASTEngine,
  options: RunScanOptions,
): Promise<ScanRun> {
  const started = Date.now();
  const loaded =
    target.kind === "local"
      ? await loadLocalTarget(target.path, engine, options.maxFiles)
      : await loadRemoteTarget(target.ref, options.githubToken, engine);
  const parsed = await engine.parseSourceFiles({ filePaths: [], virtualFiles: loaded.files, includeSourceText: true });
  const graph = await engine.buildTopologyGraph(parsed.files);
  const allFindings = await engine.runSecurityScan(parsed.files);
  const rule = options.rule ?? null;
  const findings = rule === null ? allFindings : allFindings.filter((f) => f.category === rule);
  const identity = readEngineIdentity();
  return {
    engineName: identity.name,
    engineVersion: identity.version,
    summary: loaded.summary,
    skipped: loaded.skipped,
    findings,
    fixAvailable: findFixable(engine, findings, loaded),
    functionNames: buildFunctionNames(graph),
    functionsBySeverityCounts: countBySeverity(findings),
    topFunctions: await rankFunctions(engine, graph),
    totals: {
      files: parsed.files.length,
      functions: graph.functions.length,
      edges: graph.edges.length,
      circularDeps: graph.circularDepCount,
    },
    durationMs: Date.now() - started,
    graph,
  };
}
