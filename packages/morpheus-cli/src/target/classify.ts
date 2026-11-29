import type { ParseRepositoryRef } from "morpheus-ast-core";

export type ScanTarget =
  | { readonly kind: "local"; readonly path: string }
  | { readonly kind: "remote"; readonly ref: string };

/**
 * Classifies a scan target. An existing local path always wins; otherwise a
 * value the engine's repository parser accepts is remote; anything else is
 * local so the local loader can report the missing path.
 */
export function classifyTarget(
  value: string,
  pathExists: (path: string) => boolean,
  parseRef: ParseRepositoryRef,
): ScanTarget {
  if (pathExists(value)) {
    return { kind: "local", path: value };
  }
  if (parseRef(value) !== null) {
    return { kind: "remote", ref: value };
  }
  return { kind: "local", path: value };
}
