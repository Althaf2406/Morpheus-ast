import { parseArgs } from "node:util";
import type { Threshold } from "../scan/gating.js";
import type { FindingCategory } from "morpheus-ast-core";
import { CliUsageError } from "./errors.js";
import { parseMaxFiles, parseRule, parseThreshold } from "./optionValues.js";

export { parseMaxFiles, parseRule, parseThreshold };

export type CommandName = "scan" | "fix" | "bugfix";
export const COMMANDS: readonly CommandName[] = ["scan", "fix", "bugfix"];
export const DEFAULT_MAX_FILES = 60;
export const DEFAULT_BUGFIX_OUTPUT = "bugfix.md";

export interface GlobalOptions {
  readonly json: boolean;
  readonly noColor: boolean;
  readonly help: boolean;
  readonly version: boolean;
}
export interface ScanOptions extends GlobalOptions {
  readonly target: string;
  readonly failOn: Threshold | null;
  readonly maxFiles: number;
  readonly rule: FindingCategory | null;
}
export interface FixOptions extends GlobalOptions {
  readonly target: string;
  readonly write: boolean;
  readonly showWhitespace: boolean;
  readonly rule: FindingCategory | null;
}
export interface BugfixOptions extends GlobalOptions {
  readonly findingId: string;
  readonly target: string;
  readonly outputFile: string;
}

/** Splits argv into a known command and its remaining arguments. */
export function parseCommand(argv: readonly string[]): { command: CommandName; rest: readonly string[] } {
  const [first, ...rest] = argv;
  const command = COMMANDS.find((c) => c === first);
  if (command === undefined) {
    throw new CliUsageError(`Unknown command: ${first ?? ""}. Available commands: ${COMMANDS.join(", ")}.`);
  }
  return { command, rest };
}

const GLOBAL_SPEC = {
  json: { type: "boolean" },
  "no-color": { type: "boolean" },
  help: { type: "boolean", short: "h" },
  version: { type: "boolean" },
} as const;

function parseWith<T extends Record<string, { type: "boolean" | "string"; short?: string }>>(
  argv: readonly string[],
  extra: T
) {
  try {
    return parseArgs({
      args: [...argv],
      options: { ...GLOBAL_SPEC, ...extra },
      strict: true,
      allowPositionals: true,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const token = /'([^']+)'/.exec(message)?.[1];
    throw new CliUsageError(token === undefined ? message : `Unknown option: ${token}`);
  }
}

function globals(v: Record<string, string | boolean | undefined>): GlobalOptions {
  return {
    json: v["json"] === true,
    noColor: v["no-color"] === true,
    help: v["help"] === true,
    version: v["version"] === true,
  };
}

function requirePositionals(positionals: readonly string[], names: readonly string[], max: number): void {
  const missing = names[positionals.length];
  if (missing !== undefined && positionals.length < names.length) {
    throw new CliUsageError(`Missing required argument: <${missing}>.`);
  }
  if (positionals.length > max) {
    throw new CliUsageError(`Unexpected argument: ${positionals[max] ?? ""}.`);
  }
}

export function parseScanArgs(argv: readonly string[]): ScanOptions {
  const { values, positionals } = parseWith(argv, {
    "fail-on": { type: "string" },
    "max-files": { type: "string" },
    rule: { type: "string" },
  });
  const g = globals(values);
  const failOn = values["fail-on"];
  const maxFiles = values["max-files"];
  if (!g.help && !g.version) requirePositionals(positionals, [], 1);
  return {
    ...g,
    target: positionals[0] ?? ".",
    failOn: !g.help && !g.version && failOn !== undefined ? parseThreshold(failOn) : null,
    maxFiles: !g.help && !g.version && maxFiles !== undefined ? parseMaxFiles(maxFiles) : DEFAULT_MAX_FILES,
    rule: !g.help && !g.version ? parseRule(values["rule"]) : null,
  };
}

export function parseFixArgs(argv: readonly string[]): FixOptions {
  const { values, positionals } = parseWith(argv, {
    write: { type: "boolean" },
    "show-whitespace": { type: "boolean" },
    rule: { type: "string" },
  });
  const g = globals(values);
  if (!g.help && !g.version) requirePositionals(positionals, [], 1);
  return {
    ...g,
    target: positionals[0] ?? ".",
    write: values["write"] === true,
    showWhitespace: values["show-whitespace"] === true,
    rule: !g.help && !g.version ? parseRule(values["rule"]) : null,
  };
}

export function parseBugfixArgs(argv: readonly string[]): BugfixOptions {
  const { values, positionals } = parseWith(argv, { output: { type: "string", short: "o" } });
  const g = globals(values);
  if (!g.help && !g.version) requirePositionals(positionals, ["finding-id"], 2);
  return {
    ...g,
    findingId: positionals[0] ?? "",
    target: positionals[1] ?? ".",
    outputFile: values["output"] ?? DEFAULT_BUGFIX_OUTPUT,
  };
}
