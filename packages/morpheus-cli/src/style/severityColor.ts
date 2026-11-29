import type { FindingSeverity } from "morpheus-ast-core";
import { ansi } from "./color.js";

/** ANSI SGR code per severity: bold red, red, yellow, cyan, dim. */
export const SEVERITY_CODES: Readonly<Record<FindingSeverity, string>> = {
  CRITICAL: "1;31",
  HIGH: "31",
  MEDIUM: "33",
  LOW: "36",
  INFO: "2",
};

export function severityCode(severity: FindingSeverity): string {
  return SEVERITY_CODES[severity];
}

/** Colors the severity label (or any text) with the severity's color. */
export function colorSeverity(
  severity: FindingSeverity,
  text: string,
  enabled: boolean
): string {
  return ansi(severityCode(severity), text, enabled);
}
