/**
 * tests/pbt/contracts-barrel.test.ts
 *
 * The public API barrel contains only re-export lines, every referenced file exists and stays
 * small, and the exported name set matches the pre-split declaration list.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import * as ts from "typescript";

const SRC_DIR = path.resolve(__dirname, "../../src");
const BARREL = path.join(SRC_DIR, "contracts.ts");
const MAX_LINES = 150;

const EXPECTED_NAMES: readonly string[] = [
    "AikidoFinding",
    "ApplyMutationToText",
    "ApplySurgicalMutation",
    "AwsSecurityFinding",
    "BedrockPatchRequest",
    "BedrockPatchSuggestion",
    "BlastRadiusResult",
    "BugfixSpec",
    "BuildTopologyGraph",
    "CallEdge",
    "CandidateFile",
    "CascadeStep",
    "ComputeBlastRadius",
    "ComputeMutationDiff",
    "DiffHunk",
    "DiffLine",
    "ExternalScanReport",
    "FaultInjectionRequest",
    "FaultInjectionResult",
    "FaultType",
    "FetchGitHubRepository",
    "FindingCategory",
    "FindingSeverity",
    "FingerprintText",
    "FunctionNode",
    "GenerateBedrockPatch",
    "GenerateBugfixMarkdown",
    "GenerateBugfixSpec",
    "GetSampleRepository",
    "GitHubFetchError",
    "IngestExternalFindings",
    "InjectFault",
    "LoadCode",
    "LoadResult",
    "LoadSummary",
    "ModuleNode",
    "MorpheusASTEngine",
    "MutationDiff",
    "MutationRequest",
    "MutationResult",
    "ParseRepositoryRef",
    "ParseRequest",
    "ParseResult",
    "ParseSourceFiles",
    "ParsedFile",
    "PlanRemediation",
    "RemediationOptions",
    "RepositoryRef",
    "RollbackMutation",
    "RollbackMutationText",
    "RollbackRecord",
    "RunSecurityScan",
    "SampleRepository",
    "SecurityScanResult",
    "SkipReason",
    "SkippedFile",
    "SnykVulnerability",
    "SonarQubeIssue",
    "SourceRange",
    "SpliceRange",
    "TaintPath",
    "TextMutationResult",
    "TopologyGraph",
    "VarDeclarationFact",
    "VirtualFile",
];

const REEXPORT = /^export \* from "\.\/contracts\/[A-Za-z0-9]+\.js";$/;

function codeLines(text: string): string[] {
  const out: string[] = [];
  let inBlock = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (inBlock) {
      if (line.includes("*/")) inBlock = false;
      continue;
    }
    if (line.startsWith("/*")) {
      if (!line.includes("*/")) inBlock = true;
      continue;
    }
    if (line === "" || line.startsWith("//")) continue;
    out.push(line);
  }
  return out;
}

describe("contracts barrel", () => {
  const lines = codeLines(fs.readFileSync(BARREL, "utf8"));

  it("contains only export-star re-export lines", () => {
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line).toMatch(REEXPORT);
    }
  });

  it("references existing files of at most 150 lines", () => {
    for (const line of lines) {
      const spec = /"\.\/(contracts\/[^"]+)\.js"/.exec(line);
      expect(spec).not.toBeNull();
      const file = path.join(SRC_DIR, `${spec![1]}.ts`);
      expect(fs.existsSync(file)).toBe(true);
      const count = fs.readFileSync(file, "utf8").split(/\r?\n/).length;
      expect(count).toBeLessThanOrEqual(MAX_LINES);
    }
  });

  it("exposes exactly the expected 65 names", () => {
    const program = ts.createProgram([BARREL], {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      strict: true,
      skipLibCheck: true,
      noEmit: true,
    });
    const checker = program.getTypeChecker();
    const sf = program.getSourceFile(BARREL);
    expect(sf).toBeDefined();
    const moduleSymbol = checker.getSymbolAtLocation(sf!);
    expect(moduleSymbol).toBeDefined();
    const names = checker
      .getExportsOfModule(moduleSymbol!)
      .map((s) => s.getName())
      .sort();
    expect(names).toEqual([...EXPECTED_NAMES].sort());
    expect(names).toHaveLength(65);
  });
});
