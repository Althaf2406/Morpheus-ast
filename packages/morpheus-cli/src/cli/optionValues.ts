import type { FindingCategory } from "morpheus-ast-core";
import type { Threshold } from "../scan/gating.js";
import { resolveRule, validRuleAbbreviations } from "../target/rules.js";
import { CliUsageError, unknownRuleMessage } from "./errors.js";

const THRESHOLDS: readonly Threshold[] = ["low", "medium", "high", "critical"];

/** Accepts exactly low, medium, high and critical. */
export function parseThreshold(value: string): Threshold {
  const found = THRESHOLDS.find((t) => t === value);
  if (found === undefined) {
    throw new CliUsageError(
      `Invalid --fail-on value "${value}". Accepted values: ${THRESHOLDS.join(", ")}.`
    );
  }
  return found;
}

/** Accepts exactly the integers 1 to 500, written as plain digits. */
export function parseMaxFiles(value: string): number {
  const n = /^\d+$/.test(value) ? Number(value) : Number.NaN;
  if (!Number.isInteger(n) || n < 1 || n > 500) {
    throw new CliUsageError(`Invalid --max-files value "${value}". Accepted range: integer from 1 to 500.`);
  }
  return n;
}

/** Accepts exactly the rule abbreviations; an unknown one lists every valid abbreviation. */
export function parseRule(value: string | undefined): FindingCategory | null {
  if (value === undefined) return null;
  const category = resolveRule(value);
  if (category === null) throw new CliUsageError(unknownRuleMessage(value, validRuleAbbreviations()));
  return category;
}
