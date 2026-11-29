/** Output styling: ANSI escape codes only, gated by environment and flags. */

export interface ColorFlags {
  readonly noColor: boolean;
  readonly json: boolean;
}

const RESET = "\u001b[0m";

/**
 * Color is disabled when NO_COLOR is non-empty, --no-color is passed,
 * or --json is passed. Otherwise it is enabled.
 */
export function shouldColor(env: NodeJS.ProcessEnv, flags: ColorFlags): boolean {
  const noColorEnv = env["NO_COLOR"];
  if (typeof noColorEnv === "string" && noColorEnv !== "") return false;
  if (flags.noColor) return false;
  if (flags.json) return false;
  return true;
}

/**
 * Wraps text in an ANSI SGR sequence. `code` is the SGR parameter string,
 * for example "31" or "1;33". Returns the text unchanged when disabled.
 */
export function ansi(code: string, text: string, enabled: boolean): string {
  if (!enabled) return text;
  return `\u001b[${code}m${text}${RESET}`;
}
