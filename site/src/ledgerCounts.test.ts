// @vitest-environment node
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FEATURES } from "./components/BuiltWithKiro";
import { computeLedgerCounts } from "./ledgerCounts";

const root = resolve(__dirname, "..", "..");
const counts = computeLedgerCounts(root);
// Joined so this file does not count itself as a property-test file.
const PBT_LIB = ["fast", "check"].join("-");
const fact = (name: string): string => FEATURES.find((f) => f.name === name)?.fact ?? "";

describe("Ledger facts match the repository", () => {
  it("spec counts", () => {
    expect(fact("Feature specs")).toBe(`${counts.featureSpecs} feature specs`);
    expect(fact("Bugfix specs")).toBe(`${counts.bugfixSpecs} bugfix specs`);
  });
  it("steering and hooks", () => {
    expect(fact("Steering")).toBe(`${counts.steering} steering files`);
    const hooks = counts.commandHooks + counts.agentHooks;
    expect(fact("Hooks")).toBe(
      `${hooks} hooks in ${counts.hookFiles} files (${counts.commandHooks} command, ${counts.agentHooks} agent)`,
    );
  });
  it("test file counts", () => {
    expect(fact("Tests")).toBe(`${counts.testFiles} test files`);
    expect(fact("Property-based tests")).toBe(`${counts.fastCheckFiles} test files use ${PBT_LIB}`);
  });
  it("states the enforced length limit", () => {
    expect(fact("File length")).toBe("every source file \u2264150 lines (enforced)");
  });
});
