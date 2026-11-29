import type { MutationRequest } from "./mutator.js";
import type { SecurityScanResult } from "./security.js";

/** Caller-supplied options for remediation planning. */
export interface RemediationOptions {
  /** True when the target runtime accepts the `cause` option on Error. Defaults to false. */
  readonly errorCause: boolean;
}

/**
 * Plans a deterministic fix for a finding from the source text of its file.
 * Returns null when no safe fix exists. Pure: no file system, environment or shared state.
 */
export type PlanRemediation = (
  finding: SecurityScanResult,
  sourceText: string,
  options?: RemediationOptions
) => MutationRequest | null;
