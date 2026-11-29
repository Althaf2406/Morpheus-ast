import { existsSync } from "node:fs";
import { commandHelp } from "../cli/help.js";
import { parseScanArgs } from "../cli/parseArgs.js";
import { decideExitCode } from "../scan/gating.js";
import { renderHumanReport } from "../scan/humanReport.js";
import { renderJsonReport } from "../scan/jsonReport.js";
import { runScan } from "../scan/runScan.js";
import { shouldColor } from "../style/color.js";
import { terminalWidth } from "../style/width.js";
import { classifyTarget } from "../target/classify.js";
import { guarded } from "./context.js";
import type { CommandContext } from "./context.js";

/** `morpheus scan`: loads, analyses and reports. Returns 0, 1 (gated) or 2. */
export function runScanCommand(ctx: CommandContext): Promise<number> {
  return guarded(ctx, async () => {
    const options = parseScanArgs(ctx.argv);
    if (options.help) {
      ctx.out(commandHelp("scan"));
      return 0;
    }
    const target = classifyTarget(options.target, existsSync, ctx.engine.parseRepositoryRef);
    const run = await runScan(target, ctx.engine, {
      maxFiles: options.maxFiles,
      githubToken: ctx.env["GITHUB_TOKEN"],
      rule: options.rule,
    });
    if (options.json) {
      ctx.out(renderJsonReport(run));
    } else {
      ctx.out(renderHumanReport(run, shouldColor(ctx.env, options), terminalWidth(process.stdout.columns)));
    }
    const decision = decideExitCode(run.findings, options.failOn);
    if (decision.exitCode === 1) {
      ctx.err(
        `${decision.countAtOrAbove} finding(s) at or above --fail-on ${options.failOn ?? ""}.`
      );
    }
    return decision.exitCode;
  });
}
