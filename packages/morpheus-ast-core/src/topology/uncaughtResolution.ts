/**
 * topology/uncaughtResolution.ts
 *
 * Propagates per-function exception facts through the call graph.
 */
import type { ExceptionFacts, PendingCall } from "./exceptions.js";

export interface FunctionExceptionInput {
  readonly id: string;
  readonly filePath: string;
  readonly name: string;
  readonly facts: ExceptionFacts;
}

export interface FunctionExceptionResult {
  readonly hasUncaughtException: boolean;
  readonly reasons: readonly string[];
}

/**
 * Propagates through the call graph until nothing changes. The flagged set only grows and is
 * bounded by the number of functions, so cycles terminate. Callee lookup: a name declared in the
 * caller's file wins; otherwise a name must be unique in the whole repository. `this.name()`
 * resolves only inside the caller's file, and only when the name is unique there.
 */
export function resolveUncaughtPaths(
  inputs: readonly FunctionExceptionInput[]
): Map<string, FunctionExceptionResult> {
  const byFile = new Map<string, Map<string, string[]>>();
  const global = new Map<string, string[]>();
  for (const fn of inputs) {
    let local = byFile.get(fn.filePath);
    if (local === undefined) {
      local = new Map();
      byFile.set(fn.filePath, local);
    }
    const inFile = local.get(fn.name);
    if (inFile === undefined) local.set(fn.name, [fn.id]);
    else inFile.push(fn.id);
    const everywhere = global.get(fn.name);
    if (everywhere === undefined) global.set(fn.name, [fn.id]);
    else everywhere.push(fn.id);
  }

  const resolve = (caller: FunctionExceptionInput, call: PendingCall): string | undefined => {
    const local = byFile.get(caller.filePath)?.get(call.name);
    if (local !== undefined) {
      if (local.length === 1) return local[0];
      // Several functions share the name in this file: the last declaration wins for plain calls.
      return call.viaThis ? undefined : local[local.length - 1];
    }
    if (call.viaThis) return undefined;
    const candidates = global.get(call.name);
    return candidates !== undefined && candidates.length === 1 ? candidates[0] : undefined;
  };

  const resolvedCalls = new Map<string, { id: string; name: string }[]>();
  for (const fn of inputs) {
    const targets: { id: string; name: string }[] = [];
    for (const call of fn.facts.pendingCalls) {
      const id = resolve(fn, call);
      if (id !== undefined && id !== fn.id) targets.push({ id, name: call.name });
    }
    resolvedCalls.set(fn.id, targets);
  }

  const flagged = new Set<string>();
  for (const fn of inputs) if (fn.facts.directReasons.length > 0) flagged.add(fn.id);
  let changed = true;
  while (changed) {
    changed = false;
    for (const fn of inputs) {
      if (flagged.has(fn.id)) continue;
      if ((resolvedCalls.get(fn.id) ?? []).some((t) => flagged.has(t.id))) {
        flagged.add(fn.id);
        changed = true;
      }
    }
  }

  const results = new Map<string, FunctionExceptionResult>();
  for (const fn of inputs) {
    const reasons = [...fn.facts.directReasons];
    for (const target of resolvedCalls.get(fn.id) ?? []) {
      const reason = `calls ${target.name} which can throw`;
      if (flagged.has(target.id) && !reasons.includes(reason)) reasons.push(reason);
    }
    results.set(fn.id, { hasUncaughtException: flagged.has(fn.id), reasons });
  }
  return results;
}
