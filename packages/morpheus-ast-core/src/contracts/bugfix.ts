import type { FaultType } from "./blastRadius.js";
import type { MutationRequest } from "./mutator.js";

/** Structured data for a Kiro-compliant bugfix.md document. */
export interface BugfixSpec {
  readonly specId: string;
  readonly title: string;
  readonly targetFunctionId: string;
  readonly filePath: string;
  /** Current Behavior — description of the defect. */
  readonly currentBehavior: string;
  /** Expected Behavior — description of the correct behavior. */
  readonly expectedBehavior: string;
  /** Unchanged Behavior — regression prevention properties. */
  readonly unchangedBehavior: string;
  /** The fix property: parse(print(mutate(tree))) is syntactically valid. */
  readonly fixProperty: string;
  /** The preservation property: rollback(mutate(tree)) === original. */
  readonly preservationProperty: string;
  /** The mutation request that fixes this bug. */
  readonly suggestedMutation: MutationRequest;
  readonly faultType: FaultType;
  readonly blastRadiusScore: number;
  readonly createdAt: number;
}
