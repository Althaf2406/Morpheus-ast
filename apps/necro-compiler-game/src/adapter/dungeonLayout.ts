/**
 * apps/necro-compiler-game/src/adapter/dungeonLayout.ts
 *
 * AST → Dungeon transform: rooms from functions, corridors from call edges, entities from findings.
 */

import type {
  MorpheusASTEngine,
  TopologyGraph,
  FunctionNode,
  SecurityScanResult,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";
import { buildEntities } from "./entities.js";
import type {
  RoomSize,
  DungeonRoom,
  DungeonCorridor,
  DungeonLayout,
} from "./types.js";

export function buildDungeonLayout(
  engine: MorpheusASTEngine,
  graph: TopologyGraph,
  currentFindings: readonly SecurityScanResult[],
  analyzedSources: ReadonlyMap<string, string>
): DungeonLayout {
  const findingsByFunction = groupFindingsByFunction(currentFindings);

  const rooms: DungeonRoom[] = graph.functions.map((fn) => {
    const entities = buildEntities(engine, analyzedSources, fn, findingsByFunction.get(fn.id) ?? []);
    const size = functionToRoomSize(fn);
    const corridorIds = graph.edges
      .filter((e) => e.callerId === fn.id)
      .map((e) => e.id);

    return {
      id: fn.id,
      functionName: fn.name,
      filePath: fn.filePath,
      size,
      cyclomaticComplexity: fn.cyclomaticComplexity,
      isCircularDep: fn.hasCircularDep,
      entities,
      corridorIds,
    };
  });

  const corridors: DungeonCorridor[] = graph.edges.map((e) => ({
    id: e.id,
    fromRoomId: e.callerId,
    toRoomId: e.calleeId,
    isInfiniteLoopCurse: e.isCyclic,
  }));

  const bossRoomIds = rooms
    .filter((r) => r.size === "BOSS")
    .map((r) => r.id);

  const totalEntities = rooms.reduce((sum, r) => sum + r.entities.length, 0);

  return { rooms, corridors, totalEntities, bossRoomIds };
}

function functionToRoomSize(fn: FunctionNode): RoomSize {
  if (fn.cyclomaticComplexity >= 15) return "BOSS";
  if (fn.cyclomaticComplexity >= 6) return "LARGE";
  if (fn.cyclomaticComplexity >= 3) return "MEDIUM";
  return "SMALL";
}

function groupFindingsByFunction(findings: readonly SecurityScanResult[]): Map<string, SecurityScanResult[]> {
  const map = new Map<string, SecurityScanResult[]>();
  for (const finding of findings) {
    if (finding.functionId == null) continue;
    const list = map.get(finding.functionId) ?? [];
    list.push(finding);
    map.set(finding.functionId, list);
  }
  return map;
}
