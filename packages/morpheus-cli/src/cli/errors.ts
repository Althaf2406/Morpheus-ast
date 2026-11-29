/** Message for an unknown --rule abbreviation; lists every valid one. */
export function unknownRuleMessage(value: string, valid: readonly string[]): string {
  return `Unknown rule "${value}". Valid rules: ${valid.join(", ")}.`;
}

/** Raised for usage and load errors. Always maps to exit code 2. */
export class CliUsageError extends Error {
  readonly exitCode: 2;

  constructor(message: string) {
    super(message);
    this.name = "CliUsageError";
    this.exitCode = 2;
  }
}
