/**
 * topology/riskyApis.ts
 *
 * Recognises calls to known-throwing APIs (global functions, JSON.parse, fs methods).
 */
import * as ts from "typescript";
import type { FileExceptionContext } from "./exceptions.js";
import { FS_METHODS } from "./fsDetection.js";

export const RISKY_GLOBAL_CALLS: ReadonlySet<string> = new Set([
  "fetch",
  "require",
  "decodeURIComponent",
  "encodeURIComponent",
  "decodeURI",
  "encodeURI",
  "structuredClone",
]);
export const GLOBAL_OBJECTS: ReadonlySet<string> = new Set(["globalThis", "window", "self", "global"]);
export const RISKY_OBJECT_CALLS: ReadonlySet<string> = new Set(["JSON.parse"]);

export function dotted(expr: ts.Expression): string | null {
  if (ts.isIdentifier(expr)) return expr.text;
  if (expr.kind === ts.SyntaxKind.ThisKeyword) return "this";
  if (ts.isPropertyAccessExpression(expr) && ts.isIdentifier(expr.name)) {
    const left = dotted(expr.expression);
    return left === null ? null : `${left}.${expr.name.text}`;
  }
  return null;
}

/** The text of the known-throwing API a call refers to, or null when it is not one. */
export function riskyApiName(call: ts.CallExpression, ctx: FileExceptionContext): string | null {
  const callee = call.expression;
  if (ts.isIdentifier(callee)) {
    const name = callee.text;
    if (ctx.fsFunctions.has(name)) return name;
    if (RISKY_GLOBAL_CALLS.has(name) && !ctx.localFunctionNames.has(name)) return name;
    return null;
  }
  const text = dotted(callee);
  if (text === null) return null;
  if (RISKY_OBJECT_CALLS.has(text)) return text;
  const parts = text.split(".");
  const method = parts[parts.length - 1] ?? "";
  const receiver = parts.slice(0, -1);
  const root = receiver[0] ?? "";
  if (receiver.length === 1 && GLOBAL_OBJECTS.has(root) && method === "fetch") return text;
  if (FS_METHODS.has(method) && ctx.fsReceivers.has(root)) {
    const rest = receiver.slice(1);
    if (rest.length === 0 || (rest.length === 1 && rest[0] === "promises")) return text;
  }
  return null;
}
