/**
 * topology/index.ts
 *
 * 3D Spatial Graph Compiler — transforms ParsedFile[] into a TopologyGraph
 * where modules become spatial clusters, functions become nodes sized by
 * Cyclomatic Complexity, and call relationships become directed edges.
 *
 * Governance (.kiro/steering/00-skeleton-isolation.md):
 *   - Zero `any` types
 *   - Zero domain-specific vocabulary
 *   - Zero UI framework imports
 */

import * as ts from "typescript";
import type {
  ParsedFile,
  TopologyGraph,
  ModuleNode,
  FunctionNode,
  CallEdge,
} from "../contracts.js";
import { resolveUncaughtPaths, type FunctionExceptionInput } from "./exceptions.js";
import { extractFunctions } from "./extractFunctions.js";
import { extractCallEdges } from "./callEdges.js";
import { detectCycles } from "./cycles.js";

// ─────────────────────────────────────────────────────────────────────────────
// TopologyCompiler
// ─────────────────────────────────────────────────────────────────────────────

export class TopologyCompiler {
  async build(parsedFiles: readonly ParsedFile[]): Promise<TopologyGraph> {
    const startMs = Date.now();

    const allFunctions: FunctionNode[] = [];
    const allModules: ModuleNode[] = [];
    const allEdges: CallEdge[] = [];
    let edgeCounter = 0;

    const parsedSources: {
      file: ParsedFile;
      sourceFile: ts.SourceFile;
      functions: FunctionNode[];
    }[] = [];
    const exceptionInputs: FunctionExceptionInput[] = [];

    for (const file of parsedFiles) {
      if (file.sourceText === "" || file.hasErrors) continue;

      const sourceFile = ts.createSourceFile(
        file.filePath,
        file.sourceText,
        ts.ScriptTarget.ES2022,
        true
      );

      const { functions, exceptionInputs: inputs } = extractFunctions(sourceFile, file.filePath);
      exceptionInputs.push(...inputs);
      parsedSources.push({ file, sourceFile, functions });
    }
    // Decide uncaught exception paths for the whole repository (propagates through calls).
    const uncaught = resolveUncaughtPaths(exceptionInputs);
    for (const source of parsedSources) {
      source.functions = source.functions.map((fn) => {
        const result = uncaught.get(fn.id);
        return result === undefined
          ? fn
          : { ...fn, hasUncaughtException: result.hasUncaughtException, uncaughtReasons: result.reasons };
      });
      allFunctions.push(...source.functions);
    }

    // Index every function by name so calls can be resolved across files.
    const globalByName = new Map<string, string[]>();
    for (const fn of allFunctions) {
      const ids = globalByName.get(fn.name);
      if (ids === undefined) globalByName.set(fn.name, [fn.id]);
      else ids.push(fn.id);
    }

    for (const { file, sourceFile, functions } of parsedSources) {
      const edges = extractCallEdges(sourceFile, functions, edgeCounter, globalByName);
      edgeCounter += edges.length;
      allEdges.push(...edges);

      allModules.push({
        id: `module:${file.filePath}`,
        filePath: file.filePath,
        functionIds: functions.map((f) => f.id),
        isCircularDepMember: false, // updated below
      });
    }

    // Detect circular dependencies via DFS cycle detection
    const cycles = detectCycles(allFunctions, allEdges);
    const cycleSet = new Set(cycles.flatMap((c) => c));

    // Promote isCyclic on edges and hasCircularDep on functions — rebuild as new objects
    const finalFunctions: FunctionNode[] = allFunctions.map((fn) =>
      cycleSet.has(fn.id) ? { ...fn, hasCircularDep: true } : fn
    );
    const finalEdges: CallEdge[] = allEdges.map((e) =>
      cycleSet.has(e.callerId) && cycleSet.has(e.calleeId)
        ? { ...e, isCyclic: true }
        : e
    );
    const finalModules: ModuleNode[] = allModules.map((m) => ({
      ...m,
      isCircularDepMember: m.functionIds.some((id) => cycleSet.has(id)),
    }));

    const totalComplexity = finalFunctions.reduce(
      (sum, f) => sum + f.cyclomaticComplexity, 0
    );

    return {
      modules: finalModules,
      functions: finalFunctions,
      edges: finalEdges,
      totalComplexity,
      circularDepCount: cycles.length,
      durationMs: Date.now() - startMs,
    };
  }
}
