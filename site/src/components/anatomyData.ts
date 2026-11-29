export interface Stage {
  readonly name: string;
  readonly line: string;
}
/** Each line states what packages/morpheus-ast-core does in that stage. */
export const STAGES: readonly Stage[] = [
  { name: "Parse", line: "TypeScript Compiler API" },
  { name: "Analyze", line: "Call graph, blast radius" },
  { name: "Mutate", line: "Surgical splice, rollback" },
  { name: "Verify (SHA-256)", line: "SHA-256 rollback check" },
];
export type BodyKind = "necro" | "infra" | "cli";
export interface Body {
  readonly kind: BodyKind;
  readonly label: string;
  /** Repository path, verified to exist with `ls <path>`. */
  readonly path: string;
}
export const ENGINE_PATH = "packages/morpheus-ast-core/src/index.ts";
export const BODIES: readonly Body[] = [
  { kind: "necro", label: "NECRO-COMPILER", path: "apps/necro-compiler-game/src/adapter.ts" },
  { kind: "infra", label: "InfraShield 3D", path: "apps/infrashield-chaos/src/adapter.ts" },
  { kind: "cli", label: "morpheus CLI", path: "packages/morpheus-cli/src/index.ts" },
];
