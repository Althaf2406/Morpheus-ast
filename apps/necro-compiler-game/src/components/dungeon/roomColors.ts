import * as THREE from "three";

/** Brightness multiplier for every room other than the selected monster's room. */
export const ROOM_DIM_FACTOR = 0.75;

interface Entry {
  readonly mesh: THREE.InstancedMesh;
  readonly start: number;
  readonly count: number;
  /** Instance color at full brightness. */
  readonly color: THREE.Color;
  /** Color before the last rebuild; the start of a tint cross-fade. */
  prev: THREE.Color;
}

/**
 * Per-room instance colors of the stone meshes (floor, walls, pillars). Recoloring writes
 * instance colors in place, so dimming and tint cross-fades add no draw calls.
 */
export interface RoomColors {
  /** Registers `count` consecutive instances of `mesh`, starting at `start`, as part of a room. */
  add(roomId: string, mesh: THREE.InstancedMesh, start: number, count: number, color: THREE.Color): void;
  /** Dims every room except `roomId`; `null` restores all rooms. */
  setSelectedRoom(roomId: string | null): void;
  /** Cross-fades one room from its previous tint (0) to its current tint (1); `null` ends it. */
  setFade(roomId: string | null, weight: number): void;
  /** Takes the previous colors of `earlier` as the start of the next cross-fade. */
  inheritFrom(earlier: RoomColors): void;
  /** Rewrites every instance color. */
  refresh(): void;
  /** Current entries per room, for inheritance. */
  readonly entries: ReadonlyMap<string, readonly Entry[]>;
}

export function createRoomColors(): RoomColors {
  const entries = new Map<string, Entry[]>();
  let selected: string | null = null;
  let fade: { readonly roomId: string; readonly weight: number } | null = null;
  const scratch = new THREE.Color();

  const paint = (roomId: string): void => {
    for (const entry of entries.get(roomId) ?? []) {
      if (fade?.roomId === roomId) scratch.copy(entry.prev).lerp(entry.color, fade.weight);
      else scratch.copy(entry.color);
      if (selected !== null && roomId !== selected) scratch.multiplyScalar(ROOM_DIM_FACTOR);
      for (let i = 0; i < entry.count; i += 1) entry.mesh.setColorAt(entry.start + i, scratch);
      if (entry.mesh.instanceColor !== null) entry.mesh.instanceColor.needsUpdate = true;
    }
  };
  const paintAll = (): void => entries.forEach((_, roomId) => paint(roomId));

  return {
    entries,
    add(roomId, mesh, start, count, color) {
      const list = entries.get(roomId) ?? [];
      list.push({ mesh, start, count, color, prev: color });
      entries.set(roomId, list);
    },
    setSelectedRoom(roomId) {
      if (roomId === selected) return;
      selected = roomId;
      paintAll();
    },
    setFade(roomId, weight) {
      const ended = fade?.roomId ?? null;
      fade = roomId === null ? null : { roomId, weight };
      if (ended !== null && ended !== roomId) paint(ended);
      if (roomId !== null) paint(roomId);
    },
    inheritFrom(earlier) {
      for (const [roomId, list] of entries) {
        const before = earlier.entries.get(roomId);
        list.forEach((entry, i) => {
          entry.prev = before?.[i]?.color ?? entry.color;
        });
      }
    },
    refresh: paintAll,
  };
}
