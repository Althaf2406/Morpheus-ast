/**
 * topology/varDeclaration.ts
 *
 * Finds `var` statements that can be converted to `const` or `let`. A statement that cannot be
 * converted safely is skipped silently: no fact, no error, and no effect on other statements.
 * Each skip rule is an independent predicate in SKIP_RULES.
 */
import * as ts from "typescript";
import type { VarDeclarationFact } from "../contracts.js";
import {
  collectBindingNames,
  collectScopeIdentifiers,
  countVarBindings,
  isWriteTarget,
  toSourceRange,
  walkScope,
} from "./varScope.js";

/** Everything a skip rule may inspect for one `var` statement. */
interface StatementContext {
  readonly fnNode: ts.Node;
  readonly statement: ts.VariableStatement;
  readonly names: readonly string[];
  readonly sourceFile: ts.SourceFile;
  /** Every variable-reference identifier in the function scope, in source order. */
  readonly identifiers: readonly ts.Identifier[];
  /** Number of `var` bindings per name in the function scope. */
  readonly varCounts: ReadonlyMap<string, number>;
}

type SkipRule = (ctx: StatementContext) => boolean;

/** Skips a statement whose name is referenced before the statement itself. */
const usedBeforeDeclaration: SkipRule = (ctx) => {
  const start = ctx.statement.getStart(ctx.sourceFile);
  return ctx.identifiers.some((id) => id.getStart(ctx.sourceFile) < start && ctx.names.includes(id.text));
};

/**
 * Nearest ancestor Block, CaseBlock or ModuleBlock. The search stops at the function node, so a
 * statement directly in the function body resolves to the body block (the whole function scope).
 */
function findDeclaringBlock(statement: ts.Node, fnNode: ts.Node): ts.Node {
  let current: ts.Node = statement.parent;
  while (current !== fnNode && current.parent !== undefined) {
    if (ts.isBlock(current) || ts.isCaseBlock(current) || ts.isModuleBlock(current)) return current;
    current = current.parent;
  }
  return current;
}

/** Skips a statement whose name is referenced outside the block that declares it. */
const referencedOutsideBlock: SkipRule = (ctx) => {
  const block = findDeclaringBlock(ctx.statement, ctx.fnNode);
  const blockStart = block.getStart(ctx.sourceFile);
  const blockEnd = block.getEnd();
  return ctx.identifiers.some((id) => {
    if (!ctx.names.includes(id.text)) return false;
    return id.getStart(ctx.sourceFile) < blockStart || id.getEnd() > blockEnd;
  });
};

/** Skips a statement when any of its names is bound by `var` more than once in the scope. */
const declaredMoreThanOnce: SkipRule = (ctx) => ctx.names.some((name) => (ctx.varCounts.get(name) ?? 0) > 1);

/** Ordered list of skip rules. A statement matching any rule yields no fact. */
const SKIP_RULES: readonly SkipRule[] = [usedBeforeDeclaration, referencedOutsideBlock, declaredMoreThanOnce];

function isVarStatement(node: ts.Node): node is ts.VariableStatement {
  if (!ts.isVariableStatement(node)) return false;
  if ((node.declarationList.flags & ts.NodeFlags.BlockScoped) !== 0) return false;
  return !(node.modifiers ?? []).some((m) => m.kind === ts.SyntaxKind.DeclareKeyword);
}

/** A `const`/`let` declaration is only legal where the statement sits in a statement list. */
function isInStatementList(node: ts.Node): boolean {
  const parent = node.parent;
  return (
    ts.isBlock(parent) ||
    ts.isModuleBlock(parent) ||
    ts.isCaseClause(parent) ||
    ts.isDefaultClause(parent) ||
    ts.isSourceFile(parent)
  );
}

function declaredNames(statement: ts.VariableStatement): string[] {
  return statement.declarationList.declarations.flatMap((d) => collectBindingNames(d.name));
}

/** True when any declared name is written to in the function scope, or has no initializer. */
function computeIsReassigned(ctx: StatementContext): boolean {
  const lacksInitializer = ctx.statement.declarationList.declarations.some((d) => d.initializer === undefined);
  if (lacksInitializer) return true;
  return ctx.identifiers.some((id) => ctx.names.includes(id.text) && isWriteTarget(id));
}

/** Safe-to-convert `var` declarations in a function (unsafe declarations are skipped silently). */
export function collectVarDeclarationFacts(
  fnNode: ts.Node,
  sourceFile: ts.SourceFile
): VarDeclarationFact[] {
  const identifiers = collectScopeIdentifiers(fnNode);
  const varCounts = countVarBindings(fnNode);
  const facts: VarDeclarationFact[] = [];
  walkScope(fnNode, (node) => {
    if (!isVarStatement(node) || !isInStatementList(node)) return;
    const ctx: StatementContext = {
      fnNode,
      statement: node,
      names: declaredNames(node),
      sourceFile,
      identifiers,
      varCounts,
    };
    if (ctx.names.length === 0 || SKIP_RULES.some((rule) => rule(ctx))) return;
    facts.push({
      range: toSourceRange(node, sourceFile),
      names: ctx.names,
      isReassigned: computeIsReassigned(ctx),
    });
  });
  return facts;
}
