import type { CommandName } from "./parseArgs.js";

const COMMON_OPTIONS = [
  "  --json         Write a single JSON document to stdout (no color)",
  "  --no-color     Disable ANSI colors (NO_COLOR=1 also disables them)",
  "  -h, --help     Show help",
].join("\n");

const COMMAND_HELP: Readonly<Record<CommandName, string>> = {
  scan: [
    "Usage: morpheus scan [path|owner/repo|github-url] [options]",
    "",
    "Scan a local directory or public GitHub repository for findings.",
    "",
    "Options:",
    "  --fail-on <level>  Exit 1 if a finding is at or above: low, medium, high, critical",
    "  --max-files <n>    Analyze up to n files (1-500, default 60)",
    "  --rule <name>      Only this rule: loose-eq, empty-catch, var",
    COMMON_OPTIONS,
    "",
    "Examples:",
    "  morpheus scan",
    "  morpheus scan ./src --fail-on high",
    "  morpheus scan owner/repo --json",
  ].join("\n"),
  fix: [
    "Usage: morpheus fix [path] [options]",
    "",
    "Show deterministic fixes as a diff. Files change only with --write.",
    "",
    "Options:",
    "  --write            Apply the fixes; every file is rolled back if one fails",
    "  --show-whitespace  Show re-indented lines as -/+ pairs instead of one summary line",
    "  --rule <name>      Only this rule: loose-eq, empty-catch, var",
    COMMON_OPTIONS,
    "",
    "Examples:",
    "  morpheus fix ./src",
    "  morpheus fix ./src --write",
  ].join("\n"),
  bugfix: [
    "Usage: morpheus bugfix <finding-id> [path] [options]",
    "",
    "Generate a bugfix spec in markdown for one finding.",
    "The id is the full finding id or the unique short id shown by scan.",
    "",
    "Options:",
    "  -o, --output <file>  Output file (default: bugfix.md)",
    COMMON_OPTIONS,
    "",
    "Examples:",
    "  morpheus bugfix 1a2b3c4d5e ./src",
    "  morpheus bugfix 1a2b3c4d5e -o spec.md",
  ].join("\n"),
};

export function commandHelp(command: CommandName): string {
  return COMMAND_HELP[command];
}

export function topLevelHelp(): string {
  return [
    "Usage: morpheus <command> [options]",
    "",
    "Commands:",
    "  scan [target]               Scan code and report findings",
    "  fix [path]                  Preview or apply deterministic fixes",
    "  bugfix <finding-id> [path]  Generate a bugfix spec for a finding",
    "",
    "Options:",
    "  --version      Print the version",
    "  -h, --help     Show help (also: morpheus <command> --help)",
    "",
    "Exit codes: 0 success, 1 findings at or above --fail-on, 2 usage or load error.",
  ].join("\n");
}
