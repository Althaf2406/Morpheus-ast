#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { createEngine } from "morpheus-ast-core";
import { CliUsageError } from "./cli/errors.js";
import { topLevelHelp } from "./cli/help.js";
import { parseCommand } from "./cli/parseArgs.js";
import { runBugfixCommand } from "./commands/bugfix.js";
import type { CommandContext } from "./commands/context.js";
import { runFixCommand } from "./commands/fix.js";
import { runScanCommand } from "./commands/scan.js";
import { redact } from "./loading/tokenRedaction.js";

function cliVersion(): string {
  const manifest: unknown = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8")
  );
  if (typeof manifest === "object" && manifest !== null && "version" in manifest) {
    const { version } = manifest;
    if (typeof version === "string") return version;
  }
  return "unknown";
}

/** Every stdout/stderr write passes through here so GITHUB_TOKEN is never emitted. */
function makeWriters(env: NodeJS.ProcessEnv): {
  out: (line: string) => void;
  err: (line: string) => void;
} {
  const secret = env["GITHUB_TOKEN"];
  return {
    out: (line) => void process.stdout.write(`${redact(line, secret)}\n`),
    err: (line) => void process.stderr.write(`${redact(line, secret)}\n`),
  };
}

async function main(argv: readonly string[], env: NodeJS.ProcessEnv): Promise<number> {
  const { out, err } = makeWriters(env);
  try {
    const first = argv[0];
    if (first === "--version") {
      out(cliVersion());
      return 0;
    }
    if (first === "--help" || first === "-h") {
      out(topLevelHelp());
      return 0;
    }
    if (first === undefined) {
      throw new CliUsageError(`Missing command.\n${topLevelHelp()}`);
    }
    const { command, rest } = parseCommand(argv);
    const ctx: CommandContext = { engine: createEngine(), argv: rest, env, out, err };
    if (command === "scan") return await runScanCommand(ctx);
    if (command === "fix") return await runFixCommand(ctx);
    return await runBugfixCommand(ctx);
  } catch (error) {
    err(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

process.exitCode = await main(process.argv.slice(2), process.env);
