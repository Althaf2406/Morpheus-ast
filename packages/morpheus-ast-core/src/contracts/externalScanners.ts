import type { SecurityScanResult } from "./security.js";
import type { TopologyGraph } from "./topology.js";

// ── External scanner reports ────────────────────────────────────────────────
// Shapes of the third-party reports the engine normalises into SecurityScanResult.
// Reports are untrusted input; the mapper tolerates missing or malformed fields.

/** SonarQube issue (subset of the REST API shape). */
export interface SonarQubeIssue {
  readonly key: string;
  /** BLOCKER, CRITICAL, MAJOR, MINOR or INFO. */
  readonly severity: string;
  /** BUG, VULNERABILITY or CODE_SMELL. */
  readonly type: string;
  readonly message: string;
  /** File path, usually "projectKey:relative/path.ts". */
  readonly component: string;
  readonly textRange?: {
    readonly startLine: number;
    readonly endLine: number;
    readonly startOffset: number;
    readonly endOffset: number;
  };
  /** Rule key, e.g. "typescript:S2068". */
  readonly rule: string;
}

/** Snyk vulnerability (subset). */
export interface SnykVulnerability {
  readonly id: string;
  /** critical, high, medium or low. */
  readonly severity: string;
  readonly title: string;
  readonly description: string;
  readonly packageName: string;
  readonly filePath?: string;
  readonly cvssScore?: number;
  readonly cwe?: readonly string[];
}

/** AWS Security Hub / Security Analyzer finding (subset of the ASFF shape). */
export interface AwsSecurityFinding {
  readonly Id: string;
  readonly Severity: { readonly Label: string };
  readonly Title: string;
  readonly Description: string;
  readonly Resources: readonly { readonly Id: string; readonly Type: string }[];
  readonly Types: readonly string[];
}

/** Aikido finding (subset). */
export interface AikidoFinding {
  readonly id: string;
  /** 1 (critical) to 4 (low). */
  readonly severity_level: number;
  readonly name: string;
  readonly description: string;
  readonly affected_file?: string;
  readonly cwe_ids?: readonly string[];
}

/** Any combination of scanner reports. */
export interface ExternalScanReport {
  readonly sonarqube?: readonly SonarQubeIssue[];
  readonly snyk?: readonly SnykVulnerability[];
  readonly awsSecurity?: readonly AwsSecurityFinding[];
  readonly aikido?: readonly AikidoFinding[];
}

/**
 * Normalises external scanner reports into SecurityScanResult. A finding is attached to a
 * function only when the report gives a line inside that function; whole-file findings
 * have `functionId: null`.
 */
export type IngestExternalFindings = (
  report: ExternalScanReport,
  graph: TopologyGraph
) => readonly SecurityScanResult[];
