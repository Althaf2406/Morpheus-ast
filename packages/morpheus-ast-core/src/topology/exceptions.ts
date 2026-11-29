/**
 * topology/exceptions.ts
 *
 * Deterministic rule for "uncaught exception path". A function has one only if, outside a try
 * block that has a catch clause, it contains at least one risky operation:
 *   - a `throw` statement
 *   - an `await` expression (including `for await`)
 *   - a call to a known-throwing API (see RISKY_* below)
 *   - a call to another function of the same repository that itself has an uncaught path
 *     (decided by the fixed point in `resolveUncaughtPaths`)
 *
 * Plain calls, array methods, logging and arithmetic are not risky on their own. Nested
 * functions are analysed on their own, so their operations never count for the enclosing one.
 */
import * as ts from "typescript";
import { isFunctionLike } from "./naming.js";
import { riskyApiName } from "./riskyApis.js";

export { buildFileContext } from "./fsDetection.js";
export { resolveUncaughtPaths, type FunctionExceptionInput } from "./uncaughtResolution.js";
export type { FunctionExceptionResult } from "./uncaughtResolution.js";

/** A call to a possibly repository-defined function, resolved later by name. */
export interface PendingCall {
  readonly name: string;
  /** True for `this.name(...)`, which only resolves inside the same file. */
  readonly viaThis: boolean;
}

export interface ExceptionFacts {
  /** Risky operations found outside try blocks, in source order, without duplicates. */
  readonly directReasons: readonly string[];
  /** Calls outside try blocks that may be repository functions, in source order. */
  readonly pendingCalls: readonly PendingCall[];
}

export interface FileExceptionContext {
  /** Local names bound to the fs or fs/promises module (or its `promises` object). */
  readonly fsReceivers: ReadonlySet<string>;
  /** Local names bound directly to an fs function, such as `readFile` imported by name. */
  readonly fsFunctions: ReadonlySet<string>;
  /** Names of functions declared in this file; they shadow same-named global APIs. */
  readonly localFunctionNames: ReadonlySet<string>;
}

export function collectExceptionFacts(fnNode: ts.Node, ctx: FileExceptionContext): ExceptionFacts {
  const reasons: string[] = [];
  const pending: PendingCall[] = [];
  const addReason = (reason: string): void => {
    if (!reasons.includes(reason)) reasons.push(reason);
  };
  const visit = (node: ts.Node, protectedByCatch: boolean): void => {
    if (isFunctionLike(node) || ts.isConstructorDeclaration(node) || ts.isAccessor(node)) return;
    if (ts.isTryStatement(node)) {
      const hasCatch = node.catchClause !== undefined;
      visit(node.tryBlock, protectedByCatch || hasCatch);
      // The catch clause is where the caught error is handled, so it counts as handled code.
      if (node.catchClause !== undefined) visit(node.catchClause, true);
      if (node.finallyBlock !== undefined) visit(node.finallyBlock, protectedByCatch);
      return;
    }
    if (!protectedByCatch) {
      if (ts.isThrowStatement(node)) addReason("throws");
      else if (ts.isAwaitExpression(node)) addReason("awaits without try/catch");
      else if (ts.isForOfStatement(node) && node.awaitModifier !== undefined) {
        addReason("awaits without try/catch");
      } else if (ts.isNewExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "URL"
        && !ctx.localFunctionNames.has("URL")) {
        addReason("calls new URL");
      } else if (ts.isCallExpression(node)) {
        const api = riskyApiName(node, ctx);
        if (api !== null) addReason(`calls ${api}`);
        else if (ts.isIdentifier(node.expression)) {
          pending.push({ name: node.expression.text, viaThis: false });
        } else if (
          ts.isPropertyAccessExpression(node.expression) &&
          node.expression.expression.kind === ts.SyntaxKind.ThisKeyword &&
          ts.isIdentifier(node.expression.name)
        ) {
          pending.push({ name: node.expression.name.text, viaThis: true });
        }
      }
    }
    ts.forEachChild(node, (child) => visit(child, protectedByCatch));
  };
  ts.forEachChild(fnNode, (child) => visit(child, false));
  return { directReasons: reasons, pendingCalls: pending };
}
