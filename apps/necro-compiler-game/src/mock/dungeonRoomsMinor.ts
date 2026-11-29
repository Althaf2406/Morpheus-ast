import type { DungeonRoom } from "../adapter.ts";
import { spell } from "./dungeonSpell.ts";

// --- Rooms: medium and small ---

export const mediumAndSmallRooms: readonly DungeonRoom[] = [
  // Medium rooms
  {
    id: "room-005",
    functionName: "applySurgicalMutation",
    filePath: "src/mutator/splice.ts",
    size: "MEDIUM",
    cyclomaticComplexity: 7,
    isCircularDep: false,
    corridorIds: ["cor-008"],
    entities: [
      {
        entityId: "entity-004",
        findingId: "finding-004",
        type: "SHADOW_LINT_GHOST",
        severity: "LOW",
        title: "Inconsistent return type",
        description: "Function returns different shapes in branches.",
        suggestedSpell: spell("src/mutator/splice.ts"),
      },
    ],
  },
  {
    id: "room-006",
    functionName: "rollbackMutation",
    filePath: "src/mutator/rollback.ts",
    size: "MEDIUM",
    cyclomaticComplexity: 8,
    isCircularDep: false,
    corridorIds: ["cor-009"],
    entities: [],
  },
  {
    id: "room-007",
    functionName: "generateBedrockPatch",
    filePath: "src/bedrock/advisor.ts",
    size: "MEDIUM",
    cyclomaticComplexity: 9,
    isCircularDep: false,
    corridorIds: ["cor-010"],
    entities: [
      {
        entityId: "entity-005",
        findingId: "finding-005",
        type: "POLTERGEIST_DEMON",
        severity: "HIGH",
        title: "API key in source",
        description: "Bedrock API key hardcoded in function body.",
        suggestedSpell: spell("src/bedrock/advisor.ts"),
      },
    ],
  },
  {
    id: "room-008",
    functionName: "runSecurityScan",
    filePath: "src/scanner/runner.ts",
    size: "MEDIUM",
    cyclomaticComplexity: 6,
    isCircularDep: false,
    corridorIds: ["cor-011"],
    entities: [],
  },
  // Small rooms
  {
    id: "room-009",
    functionName: "parseSourceFiles",
    filePath: "src/parser/entry.ts",
    size: "SMALL",
    cyclomaticComplexity: 2,
    isCircularDep: false,
    corridorIds: [],
    entities: [],
  },
  {
    id: "room-010",
    functionName: "emitFaultEvent",
    filePath: "src/events/emitter.ts",
    size: "SMALL",
    cyclomaticComplexity: 1,
    isCircularDep: false,
    corridorIds: [],
    entities: [
      {
        entityId: "entity-006",
        findingId: "finding-006",
        type: "ZOMBIE_VARIABLE",
        severity: "LOW",
        title: "Unused variable: eventId",
        description: "Variable eventId is never consumed.",
        suggestedSpell: null,
      },
    ],
  },
  {
    id: "room-011",
    functionName: "hashSourceText",
    filePath: "src/utils/hash.ts",
    size: "SMALL",
    cyclomaticComplexity: 2,
    isCircularDep: false,
    corridorIds: [],
    entities: [],
  },
  {
    id: "room-012",
    functionName: "formatDuration",
    filePath: "src/utils/format.ts",
    size: "SMALL",
    cyclomaticComplexity: 3,
    isCircularDep: false,
    corridorIds: [],
    entities: [],
  },
];
