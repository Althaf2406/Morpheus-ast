import type { DungeonLayout } from "../adapter.ts";
import { corridors } from "./dungeonCorridors.ts";
import { rooms } from "./dungeonRooms.ts";

export const mockDungeonLayout: DungeonLayout = {
  rooms,
  corridors,
  totalEntities: 6,
  bossRoomIds: ["room-001", "room-002"],
};
