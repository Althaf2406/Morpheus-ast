import type { DungeonRoom } from "../adapter.ts";
import { bossAndLargeRooms } from "./dungeonRoomsMajor.ts";
import { mediumAndSmallRooms } from "./dungeonRoomsMinor.ts";

// --- Rooms: 12 total, 2 boss rooms, mix of all sizes ---

export const rooms: readonly DungeonRoom[] = [...bossAndLargeRooms, ...mediumAndSmallRooms];
