import type { DungeonCorridor } from "../adapter.ts";

// --- Corridors connecting rooms ---

export const corridors: readonly DungeonCorridor[] = [
  // Infinite loop curse: circular dep between boss rooms
  { id: "cor-001", fromRoomId: "room-001", toRoomId: "room-002", isInfiniteLoopCurse: true },
  { id: "cor-002", fromRoomId: "room-001", toRoomId: "room-003", isInfiniteLoopCurse: false },
  { id: "cor-003", fromRoomId: "room-002", toRoomId: "room-001", isInfiniteLoopCurse: true },
  { id: "cor-004", fromRoomId: "room-002", toRoomId: "room-004", isInfiniteLoopCurse: false },
  { id: "cor-005", fromRoomId: "room-003", toRoomId: "room-005", isInfiniteLoopCurse: false },
  { id: "cor-006", fromRoomId: "room-004", toRoomId: "room-006", isInfiniteLoopCurse: false },
  { id: "cor-007", fromRoomId: "room-004", toRoomId: "room-007", isInfiniteLoopCurse: false },
  { id: "cor-008", fromRoomId: "room-005", toRoomId: "room-009", isInfiniteLoopCurse: false },
  { id: "cor-009", fromRoomId: "room-006", toRoomId: "room-010", isInfiniteLoopCurse: false },
  { id: "cor-010", fromRoomId: "room-007", toRoomId: "room-011", isInfiniteLoopCurse: false },
  { id: "cor-011", fromRoomId: "room-008", toRoomId: "room-012", isInfiniteLoopCurse: false },
];
