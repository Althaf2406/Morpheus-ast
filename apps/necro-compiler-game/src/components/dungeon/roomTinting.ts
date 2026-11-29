import * as THREE from "three";
import type { DungeonRoom } from "../../adapter.ts";
import type { EntityVisualState } from "../../entities/entityTransition.ts";
import type { PartBox } from "./roomParts.ts";
import { tintFor, type FindingCategoryTag, type RoomTint } from "./roomTint.ts";

/** Share of the Room_Tint color mixed into a room's stone color. */
const TINT_MIX = 0.4;

/** Room_Tint per room id, from the findings that are not yet purified. */
export function computeRoomTints(
  rooms: readonly DungeonRoom[],
  states: ReadonlyMap<string, EntityVisualState>,
): ReadonlyMap<string, RoomTint> {
  return new Map(rooms.map((room) => {
    const tags: FindingCategoryTag[] = [];
    for (const entity of room.entities) {
      if (entity.categoryTag != null && states.get(entity.entityId) !== "PURIFIED") tags.push(entity.categoryTag);
    }
    return [room.id, tintFor(tags)];
  }));
}

/** Stable key that changes only when some room's tint or wall height changes. */
export function tintSignature(tints: ReadonlyMap<string, RoomTint>): string {
  return [...tints].map(([id, tint]) => `${id}:${tint.color}:${tint.wallHeightScale}`).join("|");
}

/** Stretches wall boxes vertically about the room floor level. */
export function scaleWalls(walls: readonly PartBox[], floorY: number, scale: number): PartBox[] {
  return walls.map((w) => ({ ...w, y: floorY + (w.y - floorY) * scale, sy: w.sy * scale }));
}

/** Stone color of a room: the size group color pulled toward its tint. */
export function tintedStone(base: number, tint: RoomTint | undefined): THREE.Color {
  const color = new THREE.Color(base);
  return tint === undefined ? color : color.lerp(new THREE.Color(tint.color), TINT_MIX);
}
