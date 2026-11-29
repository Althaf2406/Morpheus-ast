import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { parseFixArgs, parseRule, parseScanArgs } from "../src/cli/parseArgs.js";
import { CliUsageError } from "../src/cli/errors.js";
import { resolveRule, validRuleAbbreviations } from "../src/target/rules.js";

// **Validates: Requirements 9.1, 9.2, 9.3, 9.4**
const VALID = ["loose-eq", "empty-catch", "var"] as const;

function usageError(run: () => unknown): CliUsageError {
  try {
    run();
  } catch (error) {
    if (error instanceof CliUsageError) return error;
    throw error;
  }
  throw new Error("expected CliUsageError");
}

describe("rule abbreviation selection", () => {
  it("resolves loose-eq to LOOSE_EQUALITY", () => {
    expect(parseScanArgs(["--rule", "loose-eq"]).rule).toBe("LOOSE_EQUALITY");
  });
  it("resolves empty-catch to EMPTY_CATCH", () => {
    expect(parseScanArgs(["--rule", "empty-catch"]).rule).toBe("EMPTY_CATCH");
  });
  it("resolves var to VAR_DECLARATION", () => {
    expect(parseScanArgs(["--rule", "var"]).rule).toBe("VAR_DECLARATION");
  });
  it("accepts the abbreviations for fix", () => {
    expect(parseFixArgs(["--rule", "var"]).rule).toBe("VAR_DECLARATION");
  });
  it("selects no rule when --rule is absent", () => {
    expect(parseScanArgs([]).rule).toBeNull();
    expect(parseRule(undefined)).toBeNull();
  });
  it("lists exactly the three valid abbreviations", () => {
    expect([...validRuleAbbreviations()].sort()).toEqual([...VALID].sort());
  });
  it("does not resolve inherited object keys", () => {
    expect(resolveRule("constructor")).toBeNull();
    expect(resolveRule("__proto__")).toBeNull();
  });
});

describe("unknown rule abbreviation error", () => {
  it("names the value, lists every valid abbreviation and uses exit code 2", () => {
    const error = usageError(() => parseScanArgs(["--rule", "bogus"]));
    expect(error.exitCode).toBe(2);
    expect(error.message).toContain('"bogus"');
    for (const name of VALID) expect(error.message).toContain(name);
  });

  it("rejects near-miss spellings and wrong case", () => {
    for (const value of ["Var", "loose_eq", "empty", "VAR_DECLARATION"]) {
      expect(() => parseFixArgs(["--rule", value])).toThrow(CliUsageError);
    }
  });

  it("Property 16: Unknown CLI abbreviation error always lists every valid abbreviation", () => {
    // Feature: more-spells, Property 16: Unknown CLI abbreviation error always lists every valid abbreviation
    const unknown = fc
      .string({ maxLength: 20 })
      .filter((s) => !(VALID as readonly string[]).includes(s));
    fc.assert(
      fc.property(unknown, fc.constantFrom("scan", "fix"), (value, command) => {
        const argv = [`--rule=${value}`];
        const error = usageError(() => (command === "scan" ? parseScanArgs(argv) : parseFixArgs(argv)));
        expect(error.exitCode).toBe(2);
        for (const name of VALID) expect(error.message).toContain(name);
      }),
      { numRuns: 100 }
    );
  });
});
