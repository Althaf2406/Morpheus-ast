/**
 * security/internalAnalysis.ts
 *
 * The engine's own analysis of the topology: unused variables, uncaught exception paths,
 * circular calls and functions with complexity of at least 15.
 */

import type { ParsedFile, SecurityScanResult, SourceRange, TopologyGraph } from "../contracts.js";
import { type Draft, IdAllocator, make } from "./findingId.js";

/** " (awaits without try/catch, calls JSON.parse)": at most three reasons, or "" when unknown. */
export function describeReasons(reasons: readonly string[] | undefined): string {
  if (reasons === undefined || reasons.length === 0) return "";
  const shown = reasons.slice(0, 3).join(", ");
  return reasons.length > 3 ? ` (${shown}, and ${reasons.length - 3} more)` : ` (${shown})`;
}

export function runInternalAnalysis(_parsedFiles: readonly ParsedFile[], graph: TopologyGraph): SecurityScanResult[] {
  const results: SecurityScanResult[] = [];
  const ids = new IdAllocator();
  const add = (
    fnIndex: number,
    discriminator: string,
    draft: Omit<Draft, "filePath" | "range" | "sourceScanner" | "cweId" | "cvssScore"> & { cweId?: string; range?: SourceRange }
  ): void => {
    const fn = graph.functions[fnIndex]!;
    const { range, ...rest } = draft;
    results.push(
      make(
        ids,
        { ...rest, filePath: fn.filePath, range: range ?? fn.range, sourceScanner: "INTERNAL", cweId: draft.cweId ?? null, cvssScore: null },
        fn.id,
        discriminator
      )
    );
  };

  graph.functions.forEach((fn, i) => {
    for (const name of fn.unusedVariables) {
      add(i, name, {
        severity: "LOW",
        category: "UNUSED_VARIABLE",
        title: `Unused variable: ${name}`,
        description: `Variable "${name}" is declared but never used in function "${fn.name}".`,
      });
    }
    if (fn.hasUncaughtException) {
      add(i, "uncaught-exception", {
        severity: "HIGH",
        category: "UNCAUGHT_EXCEPTION",
        title: `Uncaught exception path in: ${fn.name}`,
        description: `Function "${fn.name}" can throw without a surrounding try/catch${describeReasons(fn.uncaughtReasons)}. Cyclomatic complexity: ${fn.cyclomaticComplexity}.`,
        cweId: "CWE-390",
      });
    }
    if (fn.hasCircularDep) {
      add(i, "circular-call", {
        severity: "MEDIUM",
        category: "CODE_SMELL",
        title: `Circular call involving: ${fn.name}`,
        description: `Function "${fn.name}" is part of a circular call chain, which risks unbounded recursion and initialisation-order bugs.`,
        cweId: "CWE-1120",
      });
    }
    if (fn.looseEqualityCount > 0) {
      add(i, "loose-equality", {
        severity: "LOW",
        category: "LOOSE_EQUALITY",
        title: `Loose equality in: ${fn.name} (${fn.looseEqualityCount})`,
        description: `Function "${fn.name}" uses loose equality (== or !=) ${fn.looseEqualityCount} time(s); use === or !== to avoid implicit type coercion.`,
      });
    }
    for (const clause of fn.emptyCatchClauses) {
      add(i, `empty-catch:${clause.startIndex}`, {
        severity: "MEDIUM",
        category: "EMPTY_CATCH",
        title: `Empty catch clause in: ${fn.name}`,
        description: `Function "${fn.name}" has a catch clause with no statements, which silently swallows errors.`,
        range: clause,
      });
    }
    for (const decl of fn.varDeclarations) {
      add(i, `var-declaration:${decl.range.startIndex}`, {
        severity: "LOW",
        category: "VAR_DECLARATION",
        title: `var declaration in: ${fn.name} (${decl.names.join(", ")})`,
        description: `Function "${fn.name}" declares ${decl.names.join(", ")} with var; use ${decl.isReassigned ? "let" : "const"} for block scoping.`,
        range: decl.range,
      });
    }
    if (fn.cyclomaticComplexity >= 15) {
      add(i, "high-complexity", {
        severity: "MEDIUM",
        category: "VULNERABILITY",
        title: `High complexity function: ${fn.name} (CC=${fn.cyclomaticComplexity})`,
        description: `Cyclomatic complexity ${fn.cyclomaticComplexity} is at least 15; such functions are hard to audit and likely have untested paths.`,
        cweId: "CWE-1121",
      });
    }
  });
  return results;
}
