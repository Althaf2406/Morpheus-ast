/**
 * Checks every specimenData string against a real createEngine() run on the sample repository.
 * Requirements 4.1 to 4.4.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { createEngine } from "../../packages/morpheus-ast-core/src/index";
import type {
  FaultInjectionResult,
  FunctionNode,
  SecurityScanResult,
  TextMutationResult,
  TopologyGraph,
} from "../../packages/morpheus-ast-core/src/contracts";
import { BODY_CHIPS, CLI_RESULT_LINES, OUTCOME, SPECIMEN_BUG } from "./components/specimenData";

const FILE = "sample/api-gateway.ts";
const CATEGORY_LABEL = "uncaught"; // CLI label for UNCAUGHT_EXCEPTION

interface Derived {
  readonly source: string;
  readonly graph: TopologyGraph;
  readonly findings: readonly SecurityScanResult[];
  readonly fault: FaultInjectionResult;
  readonly route: FunctionNode;
  readonly fixable: (name: string) => boolean;
  readonly mutation: TextMutationResult;
}

const engine = createEngine();
let d: Derived;

function must<T>(value: T | undefined | null, what: string): T {
  if (value === undefined || value === null) throw new Error(`missing ${what}`);
  return value;
}

function findingFor(findings: readonly SecurityScanResult[], fn: FunctionNode): SecurityScanResult {
  const found = findings.find(
    (f) => f.functionId === fn.id && f.severity === "HIGH" && f.category === "UNCAUGHT_EXCEPTION",
  );
  return must(found, `HIGH UNCAUGHT_EXCEPTION finding for ${fn.name}`);
}

beforeAll(async () => {
  const sample = engine.getSampleRepository();
  const parsed = await engine.parseSourceFiles({
    filePaths: [],
    virtualFiles: sample.files,
    includeSourceText: true,
  });
  const graph = await engine.buildTopologyGraph(parsed.files);
  const findings = await engine.runSecurityScan(parsed.files);
  const source = must(sample.files.find((f) => f.filePath === FILE), FILE).sourceText;
  const route = must(graph.functions.find((f) => f.name === "routeRequest"), "routeRequest");
  const fault = await engine.injectFault(
    { targetFunctionId: route.id, faultType: "UNCAUGHT_EXCEPTION" },
    graph,
  );
  const fixable = (name: string): boolean => {
    const fn = graph.functions.find((f) => f.name === name);
    if (!fn) return false;
    return engine.planRemediation(findingFor(findings, fn), source) !== null;
  };
  const plan = must(engine.planRemediation(findingFor(findings, route), source), "routeRequest fix");
  const mutation = engine.applyMutationToText(source, plan.splices);
  d = { source, graph, findings, fault, route, fixable, mutation };
});

describe("specimenData against createEngine() on the sample repository", () => {
  it("reports a HIGH uncaught-exception finding for routeRequest (4.3)", () => {
    expect(SPECIMEN_BUG.findingLabel, "SPECIMEN_BUG.findingLabel").toBe("HIGH · uncaught exception");
    const finding = findingFor(d.findings, d.route);
    expect(finding.filePath, "finding file").toBe(FILE);
    expect(`${FILE}:${finding.range.startLine}`, "SPECIMEN_BUG.fileLabel").toBe(SPECIMEN_BUG.fileLabel);
    expect(d.route.name, "SPECIMEN_BUG.functionName").toBe(SPECIMEN_BUG.functionName);
  });

  it("derives the InfraShield chip from blast percent and affected nodes (4.2)", () => {
    const percent = Math.round(d.fault.blastRadiusScore * 100);
    const label = `${d.route.name} · blast radius ${percent}% · ${d.fault.affectedNodes.length} nodes`;
    expect(BODY_CHIPS[1]?.label, "BODY_CHIPS[infra].label").toBe(label);
  });

  it("derives the CLI chip and result lines from findings and fix availability", () => {
    const expected = CLI_RESULT_LINES.map((line) => line.text.split(" ")[1] ?? "").map((name) => {
      const fn = must(d.graph.functions.find((f) => f.name === name), name);
      const fix = d.fixable(name) ? "fix available" : "no fix";
      return `${findingFor(d.findings, fn).severity} ${name} ${CATEGORY_LABEL} · ${fix}`;
    });
    expect(CLI_RESULT_LINES.map((l) => l.text), "CLI_RESULT_LINES").toEqual(expected);
    expect(BODY_CHIPS[2]?.label, "BODY_CHIPS[cli].label").toBe(CLI_RESULT_LINES[0]?.text);
    expect(CLI_RESULT_LINES.map((l) => l.text.split(" ")[1]), "CLI function names").toEqual([
      "routeRequest",
      "handleGetUsers",
      "handleGetConfig",
    ]);
  });

  it("Necro chip rests on a HIGH UNCAUGHT_EXCEPTION finding (4.3)", () => {
    expect(BODY_CHIPS[0]?.label, "BODY_CHIPS[necro].label").toBe(
      "Poltergeist Demon · Rite of Rethrown Errors",
    );
    expect(d.findings.some((f) => f.severity === "HIGH" && f.category === "UNCAUGHT_EXCEPTION")).toBe(true);
  });

  it("copies SPECIMEN_BUG.codeLines verbatim from the sample source", () => {
    const lines = d.source.split("\n");
    for (const line of SPECIMEN_BUG.codeLines) {
      expect(line.text, `SPECIMEN_BUG.codeLines[${line.lineNumber}]`).toBe(lines[line.lineNumber - 1]);
    }
    const first = must(SPECIMEN_BUG.codeLines.find((l) => l.risky), "risky line");
    expect(first.text.trim(), "SPECIMEN_BUG.codeLine").toBe(SPECIMEN_BUG.codeLine);
  });

  it("shows OUTCOME lines in the mutator's real output and rolls back identically", async () => {
    const { mutatedSource, rollbackRecord } = d.mutation;
    const out = mutatedSource.split("\n");
    const orig = d.source.split("\n");
    // The function body sits between the signature's `{` line and the closing `}` of routeRequest.
    const first = out.indexOf(`  ${OUTCOME.opener}`);
    expect(first, "OUTCOME.opener line").toBeGreaterThan(0);
    expect(out[first - 1], "line before the opener").toBe(orig[first - 1]);
    const catchAt = out.indexOf(`  ${OUTCOME.closers[0]}`);
    expect(out.slice(catchAt, catchAt + OUTCOME.closers.length), "OUTCOME.closers").toEqual(
      OUTCOME.closers.map((line) => `  ${line}`),
    );
    const body = out.slice(first + 1, catchAt);
    expect(body.length, "OUTCOME.reindentedLines").toBe(OUTCOME.reindentedLines);
    const original = orig.slice(first, first + body.length);
    expect(body, "body lines are the original lines, indented one level").toEqual(
      original.map((line) => (line === "" ? line : `  ${line}`)),
    );
    expect(original[0], "first body line of routeRequest").toBe(SPECIMEN_BUG.codeLines[1]?.text);
    expect(OUTCOME.diffLines.map((l) => l.text)).toEqual([
      OUTCOME.opener,
      `…${OUTCOME.reindentedLines} lines re-indented`,
      ...OUTCOME.closers,
    ]);
    expect(engine.rollbackMutationText(mutatedSource, rollbackRecord), "rollback").toBe(d.source);
    const before = await engine.fingerprintText(d.source);
    const after = await engine.fingerprintText(engine.rollbackMutationText(mutatedSource, rollbackRecord));
    expect(after, "OUTCOME.rollbackBadge SHA-256").toBe(before);
    expect(OUTCOME.rollbackBadge).toBe("rollback verified · SHA-256 identical");
  });
});
