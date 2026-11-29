import { existsSync } from "node:fs";
import { runBugfix } from "../bugfix/runBugfix.js";
import { commandHelp } from "../cli/help.js";
import { parseBugfixArgs } from "../cli/parseArgs.js";
import { classifyTarget } from "../target/classify.js";
import { guarded } from "./context.js";
import type { CommandContext } from "./context.js";

/** `morpheus bugfix <finding-id> [path]`: writes a bugfix spec. Returns 0 or 2. */
export function runBugfixCommand(ctx: CommandContext): Promise<number> {
  return guarded(ctx, async () => {
    const options = parseBugfixArgs(ctx.argv);
    if (options.help) {
      ctx.out(commandHelp("bugfix"));
      return 0;
    }
    const target = classifyTarget(options.target, existsSync, ctx.engine.parseRepositoryRef);
    const { path } = await runBugfix(options.findingId, target, options.outputFile, ctx.engine, {
      maxFiles: 60,
      githubToken: ctx.env["GITHUB_TOKEN"],
    });
    ctx.out(`Wrote ${path}`);
    return 0;
  });
}
