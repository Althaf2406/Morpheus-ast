import type { DungeonRoom } from "../adapter.ts";
import { spell } from "./dungeonSpell.ts";

// --- Rooms: boss and large ---

export const bossAndLargeRooms: readonly DungeonRoom[] = [
  // Boss rooms (cyclomaticComplexity >= 15)
  {
    id: "room-001",
    functionName: "parseEntireRepository",
    filePath: "src/core/parser.ts",
    size: "BOSS",
    cyclomaticComplexity: 18,
    isCircularDep: true,
    corridorIds: ["cor-001", "cor-002"],
    entities: [
      {
        entityId: "entity-001",
        findingId: "finding-001",
        type: "POLTERGEIST_DEMON_BOSS",
        severity: "CRITICAL",
        title: "Uncaught exception in parser root",
        description: "Top-level parse errors propagate uncaught.",
        suggestedSpell: spell("src/core/parser.ts"),
      },
    ],
  },
  {
    id: "room-002",
    functionName: "resolveCircularImports",
    filePath: "src/core/resolver.ts",
    size: "BOSS",
    cyclomaticComplexity: 16,
    isCircularDep: true,
    corridorIds: ["cor-003", "cor-004"],
    entities: [
      {
        entityId: "entity-002",
        findingId: "finding-002",
        type: "POLTERGEIST_DEMON",
        severity: "HIGH",
        title: "Deep recursion without guard",
        description: "Circular import resolution can stack-overflow.",
        suggestedSpell: spell("src/core/resolver.ts"),
      },
    ],
  },
  // Large rooms
  {
    id: "room-003",
    functionName: "buildTopologyGraph",
    filePath: "src/topology/builder.ts",
    size: "LARGE",
    cyclomaticComplexity: 10,
    isCircularDep: false,
    corridorIds: ["cor-005"],
    entities: [
      {
        entityId: "entity-003",
        findingId: "finding-003",
        type: "ZOMBIE_VARIABLE",
        severity: "MEDIUM",
        title: "Unused variable: tempNodes",
        description: "Variable tempNodes is declared but never read.",
        suggestedSpell: spell("src/topology/builder.ts"),
      },
    ],
  },
  {
    id: "room-004",
    functionName: "computeBlastRadius",
    filePath: "src/blast/radius.ts",
    size: "LARGE",
    cyclomaticComplexity: 12,
    isCircularDep: false,
    corridorIds: ["cor-006", "cor-007"],
    entities: [],
  },
];
