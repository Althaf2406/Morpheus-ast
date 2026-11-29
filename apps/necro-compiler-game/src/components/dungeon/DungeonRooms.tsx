import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { DungeonRoom } from "../../adapter.ts";
import type { EntityVisualState } from "../../entities/entityTransition.ts";
import { createRoomColors, type RoomColors } from "./roomColors.ts";
import { buildRoomMeshes } from "./roomMeshes.ts";
import { computeRoomTints, tintSignature } from "./roomTinting.ts";

export { ROOM_SCALE, buildRoomMeshes } from "./roomMeshes.ts";

// --- Props ---
interface Props {
  readonly rooms:        readonly DungeonRoom[];
  readonly positions:    ReadonlyMap<string, THREE.Vector3>;
  readonly scene:        THREE.Scene;
  /** Visual state per entityId; missing ids are ALIVE. Purified findings stop counting toward a room's tint. */
  readonly entityStates?: ReadonlyMap<string, EntityVisualState>;
  /** While a monster is selected, every other room is dimmed slightly. */
  readonly selectedEntityId?: string | null;
  /** Receives the room color handle after each build (`null` on teardown). */
  readonly onColors?:    (colors: RoomColors | null) => void;
  readonly onTickUpdate: (tick: ((t: number) => void) | null) => void;
}
const NO_STATES: ReadonlyMap<string, EntityVisualState> = new Map();

export function DungeonRooms({
  rooms, positions, scene, entityStates = NO_STATES, selectedEntityId = null, onColors, onTickUpdate,
}: Props) {
  const tints     = computeRoomTints(rooms, entityStates);
  const signature = tintSignature(tints);
  // Rebuild only when some room's dominant finding (tint or wall height) changes.
  const stableTints = useMemo(() => tints, [signature]); // eslint-disable-line react-hooks/exhaustive-deps
  const selectedRoom = selectedEntityId === null
    ? null
    : rooms.find((r) => r.entities.some((e) => e.entityId === selectedEntityId))?.id ?? null;
  const colorsRef = useRef<RoomColors | null>(null);
  const selectedRef = useRef(selectedRoom);
  selectedRef.current = selectedRoom;
  useEffect(() => {
    const colors = createRoomColors();
    const dispose = buildRoomMeshes(rooms, positions, scene, stableTints, colors);
    if (colorsRef.current !== null) colors.inheritFrom(colorsRef.current);
    colors.setSelectedRoom(selectedRef.current);
    colorsRef.current = colors;
    onColors?.(colors);
    onTickUpdate(null);
    return () => {
      onColors?.(null);
      onTickUpdate(null);
      dispose();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rooms, positions, scene, stableTints]);
  useEffect(() => { colorsRef.current?.setSelectedRoom(selectedRoom); }, [selectedRoom]);
  return null;
}
