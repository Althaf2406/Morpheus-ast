import type { MorpheusASTEngine } from "morpheus-ast-core";
import { CliUsageError } from "../cli/errors.js";

/** Everything a command needs from its caller. Writers append the newline. */
export interface CommandContext {
  readonly engine: MorpheusASTEngine;
  readonly argv: readonly string[];
  readonly env: NodeJS.ProcessEnv;
  readonly out: (line: string) => void;
  readonly err: (line: string) => void;
}

/** Runs a command body and maps a CliUsageError to a message on stderr and exit code 2. */
export async function guarded(
  ctx: CommandContext,
  body: () => Promise<number>
): Promise<number> {
  try {
    return await body();
  } catch (error) {
    if (error instanceof CliUsageError) {
      ctx.err(error.message);
      return error.exitCode;
    }
    throw error;
  }
}
