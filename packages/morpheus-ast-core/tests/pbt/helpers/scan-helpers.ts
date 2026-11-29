/**
 * Shared engine and scan helpers for the new-rule property tests.
 */
import * as fc from "fast-check";
import { createEngine } from "../../../src/index.js";
import type { FindingCategory, SecurityScanResult } from "../../../src/contracts.js";

export const engine = createEngine();

export type Content = "empty" | "comment";
export const content = fc.constantFrom<Content>("empty", "comment");

/** Parses one virtual file and returns the findings of `category` from the security scan. */
export async function scanCategory(source: string, category: FindingCategory): Promise<SecurityScanResult[]> {
  const parsed = await engine.parseSourceFiles({
    filePaths: [],
    virtualFiles: [{ filePath: "a.ts", sourceText: source }],
    includeSourceText: true,
  });
  return (await engine.runSecurityScan(parsed.files)).filter((finding) => finding.category === category);
}
