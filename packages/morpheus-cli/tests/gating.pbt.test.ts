import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { createEngine } from "morpheus-ast-core";
import type { FindingSeverity, SecurityScanResult } from "morpheus-ast-core";
import { CliUsageError } from "../src/cli/errors.js";
import { parseMaxFiles, parseScanArgs, parseThreshold } from "../src/cli/parseArgs.js";
import { loadLocalTarget } from "../src/loading/localLoader.js";
import { loadRemoteTarget } from "../src/loading/remoteLoader.js";
import { decideExitCode, severityRank, thresholdRank } from "../src/scan/gating.js";
import type { Threshold } from "../src/scan/gating.js";

const SEVERITIES: readonly FindingSeverity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];
const THRESHOLDS: readonly Threshold[] = ["low", "medium", "high", "critical"];

function finding(severity: FindingSeverity, index: number): SecurityScanResult {
  return {
    findingId: `f-${index}`,
    severity,
    category: "VULNERABILITY",
    title: "t",
    description: "d",
    filePath: "a.ts",
    range: { filePath: "a.ts", startLine: 1, startColumn: 0, endLine: 1, endColumn: 1, startIndex: 0, endIndex: 1 },
    functionId: null,
    sourceScanner: "INTERNAL",
    cweId: null,
    cvssScore: null,
  };
}

const findingsArb = fc
  .array(fc.constantFrom(...SEVERITIES), { maxLength: 30 })
  .map((list) => list.map(finding));
const thresholdArb = fc.constantFrom(...THRESHOLDS);

// Feature: morpheus-cli, Property 14: Exit code is 1 if and only if some finding meets or exceeds the threshold
// **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 14.4**
describe("Property 14: severity gating", () => {
  it("ranks severities CRITICAL > HIGH > MEDIUM > LOW > INFO", () => {
    for (let i = 1; i < SEVERITIES.length; i += 1) {
      expect(severityRank(SEVERITIES[i - 1]!)).toBeGreaterThan(severityRank(SEVERITIES[i]!));
    }
  });

  it("exit code is 1 iff some finding is at or above the threshold, with the exact count", () => {
    fc.assert(
      fc.property(findingsArb, thresholdArb, (findings, threshold) => {
        const expected = findings.filter((f) => severityRank(f.severity) >= thresholdRank(threshold)).length;
        const result = decideExitCode(findings, threshold);
        expect(result.exitCode).toBe(expected > 0 ? 1 : 0);
        expect(result.countAtOrAbove).toBe(expected);
      }),
      { numRuns: 100 }
    );
  });

  it("exit code is 0 for any findings when no threshold is given", () => {
    fc.assert(
      fc.property(findingsArb, (findings) => {
        expect(decideExitCode(findings, null).exitCode).toBe(0);
      }),
      { numRuns: 100 }
    );
  });
});

function expectUsageError(error: unknown): void {
  expect(error).toBeInstanceOf(CliUsageError);
  const exitCode: number = (error as CliUsageError).exitCode;
  expect(exitCode).toBe(2);
  expect(exitCode).not.toBe(1);
}

async function rejection(run: () => unknown): Promise<unknown> {
  try {
    await run();
  } catch (error) {
    return error;
  }
  throw new Error("expected rejection");
}

// Feature: morpheus-cli, Property 15: A usage or load error never produces exit code 1
// **Validates: Requirements 8.5**
describe("Property 15: usage and load errors exit 2", () => {
  const engine = createEngine();
  const word = fc.stringMatching(/^[a-z][a-z0-9]{2,12}$/);

  it("invalid --fail-on, --max-files and unknown options raise exit code 2", () => {
    fc.assert(
      fc.property(word, (name) => {
        fc.pre(!THRESHOLDS.some((t) => t === name));
        for (const run of [
          () => parseThreshold(name),
          () => parseMaxFiles(name),
          () => parseScanArgs([`--zz${name}`]),
        ]) {
          expectUsageError(rejectionSync(run));
        }
      }),
      { numRuns: 100 }
    );
  });

  it("a missing local path raises exit code 2", async () => {
    await fc.assert(
      fc.asyncProperty(word, async (name) => {
        const missing = `/nonexistent-morpheus-root/${name}`;
        expectUsageError(await rejection(() => loadLocalTarget(missing, engine)));
      }),
      { numRuns: 20 }
    );
  });

  it("a failed remote fetch raises exit code 2", async () => {
    const statuses = fc.constantFrom(403, 404, 429, 500);
    const tokens = fc.option(word, { nil: undefined });
    await fc.assert(
      fc.asyncProperty(statuses, tokens, async (status, token) => {
        const fetchFn: typeof fetch = () => Promise.resolve(new Response("{}", { status }));
        expectUsageError(await rejection(() => loadRemoteTarget("octo/repo", token, engine, fetchFn)));
      }),
      { numRuns: 20 }
    );
  });
});

function rejectionSync(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error("expected throw");
}
