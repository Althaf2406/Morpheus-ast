import { existsSync, statSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { CliUsageError } from "../cli/errors.js";
import { commandHelp } from "../cli/help.js";
import { parseFixArgs } from "../cli/parseArgs.js";
import { NO_FIXES_MESSAGE, renderDryRun } from "../fix/dryRun.js";
import { planAllFixes } from "../fix/planAll.js";
import { writeFixes } from "../fix/writeFix.js";
import type { WriteOutcome } from "../fix/writeFix.js";
import { loadLocalTarget } from "../loading/localLoader.js";
import { shouldColor } from "../style/color.js";
import { classifyTarget } from "../target/classify.js";
import { guarded } from "./context.js";
import type { CommandContext } from "./context.js";

function reportOutcome(ctx: CommandContext, outcome: WriteOutcome): void {
  for (const w of outcome.written) {
    ctx.out(`${w.filePath}: fingerprint ${w.before} -> ${w.after}`);
  }
  for (const path of outcome.skippedStale) {
    ctx.err(`Skipped ${path}: changed on disk since the scan.`);
  }
  if (outcome.failure !== null) {
    ctx.err(`Failed on ${outcome.failure.filePath}: ${outcome.failure.message}`);
  }
  for (const path of outcome.restored) ctx.err(`Restored ${path}`);
  for (const f of outcome.restoreFailures) {
    ctx.err(`Restore failed for ${f.filePath}: ${f.message}`);
  }
}

/** `morpheus fix [path] [--write]`: local targets only. Returns 0 or 2. */
export function runFixCommand(ctx: CommandContext): Promise<number> {
  return guarded(ctx, async () => {
    const options = parseFixArgs(ctx.argv);
    if (options.help) {
      ctx.out(commandHelp("fix"));
      return 0;
    }
    const target = classifyTarget(options.target, existsSync, ctx.engine.parseRepositoryRef);
    if (target.kind === "remote") {
      throw new CliUsageError("fix requires a local path, not a remote repository.");
    }
    const { engine } = ctx;
    const loaded = await loadLocalTarget(target.path, engine);
    const parsed = await engine.parseSourceFiles({
      filePaths: [],
      virtualFiles: loaded.files,
      includeSourceText: true,
    });
    const findings = await engine.runSecurityScan(parsed.files);
    const sources = new Map(loaded.files.map((f) => [f.filePath, f.sourceText]));
    const fixes = planAllFixes(findings, sources, engine);
    if (fixes.length === 0) {
      ctx.out(NO_FIXES_MESSAGE);
      return 0;
    }
    if (!options.write) {
      ctx.out(renderDryRun(fixes, sources, engine, {
          color: shouldColor(ctx.env, options),
          showWhitespace: options.showWhitespace,
        }).text);
      return 0;
    }
    const isFile = statSync(target.path).isFile();
    const outcome = await writeFixes(fixes, sources, engine, {
      readFile: (p) => readFile(p, "utf8"),
      writeFile: (p, data) => writeFile(p, data, "utf8"),
      resolvePath: (p) => (isFile ? target.path : join(target.path, p)),
    });
    reportOutcome(ctx, outcome);
    return outcome.exitCode;
  });
}
