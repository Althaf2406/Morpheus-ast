import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { CliUsageError } from "../src/cli/errors.js";
import {
  COMMANDS,
  parseBugfixArgs,
  parseCommand,
  parseFixArgs,
  parseMaxFiles,
  parseScanArgs,
  parseThreshold,
} from "../src/cli/parseArgs.js";

function thrown(fn: () => unknown): CliUsageError {
  try {
    fn();
  } catch (error) {
    if (error instanceof CliUsageError) return error;
    throw error;
  }
  throw new Error("expected CliUsageError");
}

// Feature: morpheus-cli, Property 1: Unknown command or option names the offending token and exits 2
// **Validates: Requirements 2.5**
describe("Property 1: unknown command or option", () => {
  const unknownCommandArb = fc
    .stringMatching(/^[A-Za-z][A-Za-z0-9_-]{0,15}$/)
    .filter((s) => !COMMANDS.some((c) => c === s));
  const known = new Set(["json", "no-color", "help", "version", "fail-on", "max-files", "write", "show-whitespace", "output"]);
  const unknownOptionArb = fc
    .stringMatching(/^[a-z][a-z0-9-]{1,15}$/)
    .filter((s) => !known.has(s) && !s.endsWith("-"));

  it("unknown command is rejected with the token and exit code 2", () => {
    fc.assert(
      fc.property(unknownCommandArb, (token) => {
        const error = thrown(() => parseCommand([token]));
        expect(error.message).toContain(token);
        expect(error.exitCode).toBe(2);
      }),
      { numRuns: 100 }
    );
  });

  it("unknown option is rejected with the token and exit code 2 for every command", () => {
    const parsers = [parseScanArgs, parseFixArgs, (a: readonly string[]) => parseBugfixArgs(["id", ...a])];
    fc.assert(
      fc.property(unknownOptionArb, fc.constantFrom(...parsers), (name, parse) => {
        const token = `--${name}`;
        const error = thrown(() => parse([token]));
        expect(error.message).toContain(token);
        expect(error.exitCode).toBe(2);
      }),
      { numRuns: 100 }
    );
  });
});

// Feature: morpheus-cli, Property 2: Fail-on threshold validation accepts exactly the four named values
// **Validates: Requirements 2.7**
describe("Property 2: --fail-on validation", () => {
  const accepted = ["low", "medium", "high", "critical"];

  it("accepts each named value", () => {
    for (const value of accepted) expect(parseThreshold(value)).toBe(value);
  });

  it("rejects every other string and lists all accepted values", () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.string(), fc.constantFrom(...accepted).map((s) => s.toUpperCase() + " ")),
        (value) => {
          fc.pre(!accepted.includes(value));
          const error = thrown(() => parseThreshold(value));
          for (const name of accepted) expect(error.message).toContain(name);
          expect(error.exitCode).toBe(2);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: morpheus-cli, Property 3: Max-files validation accepts exactly the integers 1 to 500
// **Validates: Requirements 2.8**
describe("Property 3: --max-files validation", () => {
  it("accepts every integer from 1 to 500 and returns it", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 500 }), (n) => {
        expect(parseMaxFiles(String(n))).toBe(n);
      }),
      { numRuns: 100 }
    );
  });

  it("rejects integers outside the range with the accepted range in the message", () => {
    const outside = fc.oneof(fc.integer({ min: -100000, max: 0 }), fc.integer({ min: 501, max: 100000 }));
    fc.assert(
      fc.property(outside, (n) => {
        const error = thrown(() => parseMaxFiles(String(n)));
        expect(error.message).toContain("1 to 500");
        expect(error.exitCode).toBe(2);
      }),
      { numRuns: 100 }
    );
  });

  it("rejects fractional, padded, suffixed and arbitrary non-integer text", () => {
    const junk = fc.oneof(
      fc.double({ min: 0.01, max: 499, noInteger: true }).map(String),
      fc.integer({ min: 1, max: 500 }).map((n) => ` ${n}`),
      fc.integer({ min: 1, max: 500 }).map((n) => `${n}x`),
      fc.string().filter((s) => !/^[0-9]+$/.test(s))
    );
    fc.assert(
      fc.property(junk, (value) => {
        expect(thrown(() => parseMaxFiles(value)).exitCode).toBe(2);
      }),
      { numRuns: 100 }
    );
  });
});
