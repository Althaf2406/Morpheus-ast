/**
 * security/severity.ts
 *
 * Maps scanner-specific severity values to FindingSeverity.
 */

import type { FindingSeverity } from "../contracts.js";
import { asString } from "./untrustedReaders.js";

export function sonarSeverity(raw: unknown): FindingSeverity {
  switch (asString(raw).toUpperCase()) {
    case "BLOCKER":
    case "CRITICAL": return "CRITICAL";
    case "MAJOR": return "HIGH";
    case "MINOR": return "MEDIUM";
    case "INFO": return "INFO";
    default: return "LOW";
  }
}

export function snykSeverity(raw: unknown): FindingSeverity {
  switch (asString(raw).toLowerCase()) {
    case "critical": return "CRITICAL";
    case "high": return "HIGH";
    case "medium": return "MEDIUM";
    case "low": return "LOW";
    default: return "INFO";
  }
}

export function awsSeverity(raw: unknown): FindingSeverity {
  switch (asString(raw).toUpperCase()) {
    case "CRITICAL": return "CRITICAL";
    case "HIGH": return "HIGH";
    case "MEDIUM": return "MEDIUM";
    case "LOW": return "LOW";
    default: return "INFO";
  }
}

export function aikidoSeverity(raw: unknown): FindingSeverity {
  switch (raw) {
    case 1: return "CRITICAL";
    case 2: return "HIGH";
    case 3: return "MEDIUM";
    default: return "LOW";
  }
}
