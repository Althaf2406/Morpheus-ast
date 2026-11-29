import { describe, it, expect } from "vitest";
import {
  parseBugfixArgs,
  parseCommand,
  parseFixArgs,
  parseMaxFiles,
  parseScanArgs,
  parseThreshold,
} from "../src/cli/parseArgs.js";
import { CliUsageError } from "../src/cli/errors.js";
import { commandHelp, topLevelHelp } from "../src/cli/help.js";

// **Validates: Requirements 14.3, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8**

function usageError(run: () => unknown): CliUsageError {
  try {
    run();
  } catch (error) {
    if (error instanceof CliUsageError) return error;
    throw error;
  }
  throw new Error("expected CliUsageError");
}

describe("parseCommand", () => {
  it("splits a known command from its arguments", () => {
    expect(parseCommand(["scan", "./src", "--json"])).toEqual({ command: "scan", rest: ["./src", "--json"] });
  });

  it("names an unknown command and uses exit code 2", () => {
    const error = usageError(() => parseCommand(["deploy"]));
    expect(error.message).toContain("deploy");
    expect(error.exitCode).toBe(2);
  });
});

describe("parseScanArgs", () => {
  it("applies defaults", () => {
    expect(parseScanArgs([])).toEqual({
      json: false, noColor: false, help: false, version: false,
      target: ".", failOn: null, maxFiles: 60, rule: null,
    });
  });

  it("parses a target and all options", () => {
    const o = parseScanArgs(["src", "--json", "--no-color", "--fail-on", "high", "--max-files", "120"]);
    expect(o).toMatchObject({ target: "src", json: true, noColor: true, failOn: "high", maxFiles: 120 });
  });

  it("reports --help and --version flags without validating other input", () => {
    expect(parseScanArgs(["--help"]).help).toBe(true);
    expect(parseScanArgs(["--version"]).version).toBe(true);
    expect(parseScanArgs(["-h", "--fail-on", "bogus"]).help).toBe(true);
  });

  it("names an unknown option", () => {
    const error = usageError(() => parseScanArgs(["--bogus"]));
    expect(error.message).toContain("--bogus");
    expect(error.exitCode).toBe(2);
  });

  it("rejects an extra positional argument by name", () => {
    expect(usageError(() => parseScanArgs(["a", "b"])).message).toContain("b");
  });

  it("rejects a bad --fail-on listing the accepted values", () => {
    const message = usageError(() => parseScanArgs(["--fail-on", "severe"])).message;
    for (const v of ["low", "medium", "high", "critical"]) expect(message).toContain(v);
  });

  it("rejects a bad --max-files stating the range", () => {
    for (const bad of ["0", "501", "1.5", "abc", ""]) {
      expect(usageError(() => parseScanArgs(["--max-files", bad])).message).toContain("1 to 500");
    }
  });
});

describe("parseThreshold and parseMaxFiles", () => {
  it("accepts the boundaries", () => {
    expect(parseThreshold("critical")).toBe("critical");
    expect(parseMaxFiles("1")).toBe(1);
    expect(parseMaxFiles("500")).toBe(500);
  });
});

describe("parseFixArgs", () => {
  it("defaults to the current directory without --write", () => {
    expect(parseFixArgs([])).toMatchObject({ target: ".", write: false });
  });

  it("parses --show-whitespace", () => {
    expect(parseFixArgs([]).showWhitespace).toBe(false);
    expect(parseFixArgs(["--show-whitespace"]).showWhitespace).toBe(true);
  });

  it("parses a path and --write", () => {
    expect(parseFixArgs(["lib", "--write"])).toMatchObject({ target: "lib", write: true });
  });

  it("names an unknown option", () => {
    expect(usageError(() => parseFixArgs(["--force"])).message).toContain("--force");
  });

  it("reports --help", () => {
    expect(parseFixArgs(["--help"]).help).toBe(true);
  });
});

describe("parseBugfixArgs", () => {
  it("parses id, target and output", () => {
    expect(parseBugfixArgs(["F-1", "src", "-o", "spec.md"])).toMatchObject({
      findingId: "F-1", target: "src", outputFile: "spec.md",
    });
  });

  it("defaults target and output file", () => {
    expect(parseBugfixArgs(["F-1"])).toMatchObject({ target: ".", outputFile: "bugfix.md" });
  });

  it("names the missing finding id", () => {
    const error = usageError(() => parseBugfixArgs([]));
    expect(error.message).toContain("finding-id");
    expect(error.exitCode).toBe(2);
  });

  it("names an unknown option", () => {
    expect(usageError(() => parseBugfixArgs(["F-1", "--nope"])).message).toContain("--nope");
  });

  it("allows --help without the finding id", () => {
    expect(parseBugfixArgs(["--help"]).help).toBe(true);
  });
});

describe("help text", () => {
  it("lists every command at the top level", () => {
    const text = topLevelHelp();
    for (const c of ["scan", "fix", "bugfix"]) expect(text).toContain(c);
  });

  it("gives usage, options and examples per command", () => {
    for (const c of ["scan", "fix", "bugfix"] as const) {
      const text = commandHelp(c);
      expect(text).toContain(`Usage: morpheus ${c}`);
      expect(text).toContain("Options:");
      expect(text).toContain("Examples:");
    }
  });
});
