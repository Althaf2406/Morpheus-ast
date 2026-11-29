import type { BugfixSpec } from "./bugfix.js";
import type { SourceRange } from "./parser.js";

/** Severity level of a security or quality finding. */
export type FindingSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO";

/** Category of a security or quality finding. */
export type FindingCategory =
  | "VULNERABILITY"
  | "CODE_SMELL"
  | "SECRET_LEAK"
  | "DEPENDENCY_RISK"
  | "UNCAUGHT_EXCEPTION"
  | "UNUSED_VARIABLE"
  | "PROTOTYPE_POLLUTION"
  | "INJECTION"
  | "AUTH_BYPASS"
  | "LOOSE_EQUALITY"
  | "EMPTY_CATCH"
  | "VAR_DECLARATION";

/** A single finding from a security or static analysis tool. */
export interface SecurityScanResult {
  readonly findingId: string;
  readonly severity: FindingSeverity;
  readonly category: FindingCategory;
  readonly title: string;
  readonly description: string;
  readonly filePath: string;
  readonly range: SourceRange;
  /** The function ID this finding belongs to, if determinable. */
  readonly functionId: string | null;
  /** The source tool that produced this finding. */
  readonly sourceScanner: "SONARQUBE" | "SNYK" | "AIKIDO" | "AWS_SECURITY_ANALYZER" | "INTERNAL";
  /** CWE identifier if applicable. */
  readonly cweId: string | null;
  /** CVSS score if applicable (0–10). */
  readonly cvssScore: number | null;
}

/** Renders a BugfixSpec as the markdown text of a bugfix.md file. */
export type GenerateBugfixMarkdown = (spec: BugfixSpec) => string;
