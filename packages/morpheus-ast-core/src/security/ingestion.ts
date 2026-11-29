/**
 * security/ingestion.ts
 *
 * Normalises findings from SonarQube, Snyk, AWS Security Hub and Aikido into
 * SecurityScanResult, and runs the engine's own lightweight analysis.
 *
 * External reports are untrusted JSON: every field is read defensively, a malformed
 * entry yields a finding with safe defaults instead of throwing, and severities are
 * always one of the five FindingSeverity values. A finding is attached to a function
 * (`functionId`) only when the report gives a line inside it (innermost wins);
 * whole-file findings have `functionId: null`. No domain vocabulary, no `any`.
 */

import type {
  AikidoFinding,
  AwsSecurityFinding,
  ParsedFile,
  SecurityScanResult,
  SnykVulnerability,
  SonarQubeIssue,
  SourceRange,
  TopologyGraph,
} from "../contracts.js";
import { aikidoCategory, awsCategory, sonarCategory } from "./category.js";
import { type Draft, IdAllocator, findFunctionId, make } from "./findingId.js";
import { runInternalAnalysis } from "./internalAnalysis.js";
import { aikidoSeverity, awsSeverity, snykSeverity, sonarSeverity } from "./severity.js";
import { asArray, asBag, asFiniteNumber, asString, firstString, unknownLocation } from "./untrustedReaders.js";

export type { AikidoFinding, AwsSecurityFinding, SnykVulnerability, SonarQubeIssue } from "../contracts.js";

export class SecurityIngestionAdapter {

  ingestSonarQube(issues: readonly SonarQubeIssue[], graph: TopologyGraph): SecurityScanResult[] {
    const ids = new IdAllocator();
    return asArray(issues).map((raw) => {
      const issue = asBag(raw);
      const component = asString(issue["component"], "unknown");
      const rule = asString(issue["rule"]);
      const message = asString(issue["message"]);
      const textRange = asBag(issue["textRange"]);
      const startLine = asFiniteNumber(textRange["startLine"]);
      const endLine = asFiniteNumber(textRange["endLine"]);

      const range: SourceRange =
        startLine !== null && startLine >= 1
          ? {
              filePath: component,
              startLine,
              startColumn: asFiniteNumber(textRange["startOffset"]) ?? 0,
              endLine: endLine !== null && endLine >= startLine ? endLine : startLine,
              endColumn: asFiniteNumber(textRange["endOffset"]) ?? 0,
              startIndex: 0,
              endIndex: 0,
            }
          : unknownLocation(component);

      return this.finish(graph, ids, {
        severity: sonarSeverity(issue["severity"]),
        category: sonarCategory(asString(issue["type"]), rule),
        title: rule.length > 0 ? `[${rule}] ${message}` : message,
        description: message,
        filePath: component,
        range,
        sourceScanner: "SONARQUBE",
        cweId: null,
        cvssScore: null,
      });
    });
  }

  ingestSnyk(vulns: readonly SnykVulnerability[], graph: TopologyGraph): SecurityScanResult[] {
    const ids = new IdAllocator();
    return asArray(vulns).map((raw) => {
      const v = asBag(raw);
      const filePath = asString(v["filePath"], "unknown");
      const cvss = asFiniteNumber(v["cvssScore"]);
      const packageName = asString(v["packageName"]);
      const title = asString(v["title"]);

      return this.finish(graph, ids, {
        severity: snykSeverity(v["severity"]),
        category: "DEPENDENCY_RISK",
        title: packageName.length > 0 ? `${title} (${packageName})` : title,
        description: asString(v["description"]),
        filePath,
        range: unknownLocation(filePath),
        sourceScanner: "SNYK",
        cweId: firstString(v["cwe"]),
        cvssScore: cvss !== null && cvss >= 0 && cvss <= 10 ? cvss : null,
      });
    });
  }

  ingestAwsSecurity(findings: readonly AwsSecurityFinding[], graph: TopologyGraph): SecurityScanResult[] {
    const ids = new IdAllocator();
    return asArray(findings).map((raw) => {
      const f = asBag(raw);
      const firstResource = asBag(asArray(f["Resources"])[0]);
      const filePath = asString(firstResource["Id"], "unknown");

      return this.finish(graph, ids, {
        severity: awsSeverity(asBag(f["Severity"])["Label"]),
        category: awsCategory(asArray(f["Types"])),
        title: asString(f["Title"]),
        description: asString(f["Description"]),
        filePath,
        range: unknownLocation(filePath),
        sourceScanner: "AWS_SECURITY_ANALYZER",
        cweId: null,
        cvssScore: null,
      });
    });
  }

  ingestAikido(findings: readonly AikidoFinding[], graph: TopologyGraph): SecurityScanResult[] {
    const ids = new IdAllocator();
    return asArray(findings).map((raw) => {
      const f = asBag(raw);
      const filePath = asString(f["affected_file"], "unknown");
      const name = asString(f["name"]);

      return this.finish(graph, ids, {
        severity: aikidoSeverity(f["severity_level"]),
        category: aikidoCategory(name),
        title: name,
        description: asString(f["description"]),
        filePath,
        range: unknownLocation(filePath),
        sourceScanner: "AIKIDO",
        cweId: firstString(f["cwe_ids"]),
        cvssScore: null,
      });
    });
  }

  /**
   * The engine's own analysis of the topology: unused variables, uncaught exception paths,
   * circular calls and functions with complexity of at least 15.
   */
  runInternalAnalysis(parsedFiles: readonly ParsedFile[], graph: TopologyGraph): SecurityScanResult[] {
    return runInternalAnalysis(parsedFiles, graph);
  }

  private finish(graph: TopologyGraph, ids: IdAllocator, draft: Draft): SecurityScanResult {
    return make(ids, draft, findFunctionId(draft.range, graph), draft.title);
  }
}
