import type { SourceRange } from "./parser.js";

/** Represents a single function node in the topology graph. */
export interface FunctionNode {
  readonly id: string;
  readonly name: string;
  readonly filePath: string;
  readonly range: SourceRange;
  /** McCabe Cyclomatic Complexity score. */
  readonly cyclomaticComplexity: number;
  /** True if this function participates in a circular dependency cycle. */
  readonly hasCircularDep: boolean;
  /** Names of unused variables declared inside this function. */
  readonly unusedVariables: readonly string[];
  /** True if this function contains at least one unhandled exception path. */
  readonly hasUncaughtException: boolean;
  /**
   * Why the function has an uncaught exception path, for example "awaits without try/catch",
   * "calls JSON.parse", "throws" or "calls load which can throw". Empty when there is none.
   */
  readonly uncaughtReasons?: readonly string[];
  /** Number of parameters. */
  readonly parameterCount: number;
  /** Count of `==`/`!=` comparisons, excluding any compared against the literal `null`. */
  readonly looseEqualityCount: number;
  /** One entry per empty `catch` clause eligible for a finding (excludes loop-adjacent ones). */
  readonly emptyCatchClauses: readonly SourceRange[];
  /** One entry per `var` declaration that is safe to convert. */
  readonly varDeclarations: readonly VarDeclarationFact[];
}

/** One safely-convertible `var` declaration found inside a function. */
export interface VarDeclarationFact {
  readonly range: SourceRange;
  /** Names declared by this statement, e.g. ["a", "b"] for `var a = 1, b = 2;`. */
  readonly names: readonly string[];
  /** True when any declared name is reassigned or updated in the function scope. */
  readonly isReassigned: boolean;
}

/** Represents a module (file) cluster in the 3D spatial graph. */
export interface ModuleNode {
  readonly id: string;
  readonly filePath: string;
  /** Functions contained in this module. */
  readonly functionIds: readonly string[];
  /** True if this module is part of a circular dependency chain. */
  readonly isCircularDepMember: boolean;
}

/** A directed call edge between two function nodes. */
export interface CallEdge {
  readonly id: string;
  readonly callerId: string;
  readonly calleeId: string;
  readonly callSite: SourceRange;
  /** True if this edge is part of a circular dependency cycle. */
  readonly isCyclic: boolean;
}

/** The complete 3D spatial topology graph produced by the topology compiler. */
export interface TopologyGraph {
  readonly modules: readonly ModuleNode[];
  readonly functions: readonly FunctionNode[];
  readonly edges: readonly CallEdge[];
  /** Total cyclomatic complexity across all functions. */
  readonly totalComplexity: number;
  /** Number of detected circular dependency cycles. */
  readonly circularDepCount: number;
  readonly durationMs: number;
}
