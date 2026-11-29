import * as ts from "typescript";
import type { FunctionNode } from "../contracts.js";
import { computeFunctionNames, isFunctionLike, legacyFunctionName } from "./naming.js";
import { collectLooseEqualityFacts } from "./looseEquality.js";
import { collectEmptyCatchFacts } from "./emptyCatch.js";
import { collectVarDeclarationFacts } from "./varDeclaration.js";
import {
  buildFileContext,
  collectExceptionFacts,
  type FunctionExceptionInput,
} from "./exceptions.js";
import { getSourceRange } from "./sourceRange.js";
import { computeCyclomaticComplexity } from "./complexity.js";
import { detectUnusedVariables } from "./unusedVariables.js";

// ─────────────────────────────────────────────────────────────────────────
// Function extraction
// ─────────────────────────────────────────────────────────────────────────

export function extractFunctions(
  sourceFile: ts.SourceFile,
  filePath: string
): { functions: FunctionNode[]; exceptionInputs: FunctionExceptionInput[] } {
  const results: FunctionNode[] = [];
  const exceptionInputs: FunctionExceptionInput[] = [];
  const names = computeFunctionNames(sourceFile);
  const localNames = new Set<string>();
  for (const name of names.values()) localNames.add(name);
  const context = buildFileContext(sourceFile, localNames);
  let fnCounter = 0;
  const visit = (node: ts.Node): void => {
    if (isFunctionLike(node)) {
      const name = names.get(node) ?? legacyFunctionName(node, sourceFile);
      const id = `fn:${filePath}:${fnCounter++}:${legacyFunctionName(node, sourceFile)}`;
      const range = getSourceRange(node, sourceFile, filePath);
      const complexity = computeCyclomaticComplexity(node);
      const unusedVars = detectUnusedVariables(node, sourceFile);
      const facts = collectExceptionFacts(node, context);
      exceptionInputs.push({ id, filePath, name, facts });
      results.push({
        id,
        name,
        filePath,
        range,
        cyclomaticComplexity: complexity,
        hasCircularDep: false, // set by cycle detection
        unusedVariables: unusedVars,
        hasUncaughtException: false, // set once every file is analysed
        parameterCount: node.parameters.length,
        looseEqualityCount: collectLooseEqualityFacts(node),
        emptyCatchClauses: collectEmptyCatchFacts(node, sourceFile),
        varDeclarations: collectVarDeclarationFacts(node, sourceFile),
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return { functions: results, exceptionInputs };
}
