import { describe, expect, it } from "vitest";
import { mockDungeonLayout } from "./dungeonLayout.ts";
import snapshot from "./__fixtures__/dungeonLayout.snapshot.json";

/**
 * Property 11: Dungeon layout split preserves exported names and output.
 * **Validates: Requirements 8.2**
 * The snapshot JSON was generated from the pre-split dungeonLayout.ts (git HEAD).
 */
describe("mockDungeonLayout preservation", () => {
  it("has 12 rooms and 11 corridors", () => {
    expect(mockDungeonLayout.rooms).toHaveLength(12);
    expect(mockDungeonLayout.corridors).toHaveLength(11);
  });

  it("deep-equals the pre-split value", () => {
    expect(mockDungeonLayout).toEqual(snapshot);
  });
});
