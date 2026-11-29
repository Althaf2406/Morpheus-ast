/**
 * apps/necro-compiler-game/src/adapter/types.ts
 *
 * UI-facing data shapes of the adapter (domain-specific names live HERE, not in core).
 * Imports core through contracts only.
 */

import type {
  FindingSeverity,
  MutationRequest,
  MutationDiff,
  MutationResult,
  BedrockPatchSuggestion,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";
import type { FindingCategoryTag } from "../components/dungeon/roomTint.js";

/** Room size category derived from Cyclomatic Complexity. */
export type RoomSize = "SMALL" | "MEDIUM" | "LARGE" | "BOSS";

/** Type of enemy entity spawned from a security finding. */
export type EntityType =
  | "POLTERGEIST_DEMON_BOSS"
  | "POLTERGEIST_DEMON"
  | "ZOMBIE_VARIABLE"
  | "SHADOW_LINT_GHOST"
  | "MIMIC"
  | "SILENT_WRAITH"
  | "HOISTED_REVENANT";

/** A dungeon room representing a function node. */
export interface DungeonRoom {
  readonly id: string;
  readonly functionName: string;
  readonly filePath: string;
  readonly size: RoomSize;
  readonly cyclomaticComplexity: number;
  readonly isCircularDep: boolean;
  readonly entities: readonly DungeonEntity[];
  readonly corridorIds: readonly string[];
}

/** A monster/entity spawned from a security finding. */
export interface DungeonEntity {
  readonly entityId: string;
  readonly findingId: string;
  readonly type: EntityType;
  readonly severity: FindingSeverity;
  readonly title: string;
  readonly description: string;
  /** The pre-computed splice that destroys this entity when cast. */
  readonly suggestedSpell: MutationRequest | null;
  /** Room_Tint category of the finding; absent or null when the category has no tint. */
  readonly categoryTag?: FindingCategoryTag | null;
}

/** A corridor between two dungeon rooms (represents a call edge). */
export interface DungeonCorridor {
  readonly id: string;
  readonly fromRoomId: string;
  readonly toRoomId: string;
  readonly isInfiniteLoopCurse: boolean;
}

/** Full dungeon layout passed to Person B's Three.js renderer. */
export interface DungeonLayout {
  readonly rooms: readonly DungeonRoom[];
  readonly corridors: readonly DungeonCorridor[];
  readonly totalEntities: number;
  readonly bossRoomIds: readonly string[];
}

/** State snapshot for the Live Engine Inspector overlay. */
export interface DungeonTelemetry {
  readonly roomCount: number;
  readonly entityCount: number;
  readonly lastSpellCast: MutationResult | null;
  readonly lastSpellRollback: boolean;
  readonly activeAISuggestion: BedrockPatchSuggestion | null;
  /** Line diff of the most recent spell (kept after undo); null before the first cast. */
  readonly lastDiff: MutationDiff | null;
  /** Name of the function the most recent spell targeted, when it could be located. */
  readonly targetFunction: string | null;
  readonly fingerprints: SourceFingerprints;
  /** True when the text after undo has the same SHA-256 as before the cast; null until an undo. */
  readonly rollbackVerified: boolean | null;
}

/** SHA-256 hex of the edited file before the spell, after it, and after undo. */
export interface SourceFingerprints {
  readonly before: string | null;
  readonly afterMutation: string | null;
  readonly afterRollback: string | null;
}

export const NO_FINGERPRINTS: SourceFingerprints = { before: null, afterMutation: null, afterRollback: null };
