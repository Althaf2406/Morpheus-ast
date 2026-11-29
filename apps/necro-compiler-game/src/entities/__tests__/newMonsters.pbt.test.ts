/**
 * Tests for the monster mapping of the three new finding categories.
 *
 * Feature: more-spells, Property 15: Finding-category-to-Monster mapping is total and stable
 * **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5**
 */
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { CandidateFile } from "../../../../../packages/morpheus-ast-core/src/contracts.js";
import { createNecroAdapter, type EntityType } from "../../adapter.ts";
import { LORE_NAME } from "../../hud/loreNames.ts";
import { MONSTER_CONFIG } from "../monsterConfig.ts";

type NewType = "MIMIC" | "SILENT_WRAITH" | "HOISTED_REVENANT";

const NEW_TYPES: readonly NewType[] = ["MIMIC", "SILENT_WRAITH", "HOISTED_REVENANT"];

/** One function per rule; each trips exactly its own detector. */
const SNIPPETS: Record<NewType, (name: string) => string> = {
  MIMIC: (n) => `export function ${n}(a: number, b: number): boolean {\n  return a == b;\n}\n`,
  SILENT_WRAITH: (n) =>
    `export function ${n}(a: string): void {\n  try {\n    JSON.parse(a);\n  } catch (e) {\n  }\n}\n`,
  HOISTED_REVENANT: (n) => `export function ${n}(a: number): number {\n  var total = a + 1;\n  return total;\n}\n`,
};

async function entityTypesByRoom(files: readonly CandidateFile[]): Promise<Map<string, EntityType[]>> {
  const adapter = createNecroAdapter();
  const outcome = await adapter.loadFromCandidates(files);
  if (!outcome.ok) throw new Error(outcome.message);
  const map = new Map<string, EntityType[]>();
  for (const room of adapter.buildDungeonLayout().rooms) {
    map.set(room.functionName, room.entities.map((e) => e.type));
  }
  return map;
}

describe("new monster mapping", () => {
  it.each([
    ["MIMIC", "Mimic"],
    ["SILENT_WRAITH", "Silent Wraith"],
    ["HOISTED_REVENANT", "Hoisted Revenant"],
  ] as const)("%s has lore name %s", (type, name) => {
    expect(LORE_NAME[type]).toBe(name);
  });

  it("has non-empty lore names for the new types", () => {
    for (const type of NEW_TYPES) expect(LORE_NAME[type].trim().length).toBeGreaterThan(0);
  });

  it("gives the new types pairwise distinct tints, different from the existing types", () => {
    const colors = (Object.keys(MONSTER_CONFIG) as EntityType[]).map((t) => MONSTER_CONFIG[t].color.toLowerCase());
    expect(new Set(colors).size).toBe(colors.length);
  });

  it("maps each new category to its monster", async () => {
    for (const type of NEW_TYPES) {
      const rooms = await entityTypesByRoom([{ path: "src/one.ts", content: SNIPPETS[type]("target") }]);
      expect(rooms.get("target")).toContain(type);
    }
  });

  it("maps categories to monsters totally and stably for any combination", async () => {
    await fc.assert(
      fc.asyncProperty(fc.subarray([...NEW_TYPES], { minLength: 1 }), async (chosen) => {
        const content = chosen.map((t) => SNIPPETS[t](`fn_${t.toLowerCase()}`)).join("\n");
        const files: CandidateFile[] = [{ path: "src/combo.ts", content }];
        const first = await entityTypesByRoom(files);
        const second = await entityTypesByRoom(files);
        expect([...second.entries()]).toEqual([...first.entries()]);
        for (const t of NEW_TYPES) {
          const types = first.get(`fn_${t.toLowerCase()}`) ?? [];
          expect(types.includes(t)).toBe(chosen.includes(t));
        }
      }),
      { numRuns: 100 }
    );
  }, 120_000);
});
