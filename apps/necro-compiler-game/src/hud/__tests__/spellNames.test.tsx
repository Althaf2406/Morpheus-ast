// @vitest-environment jsdom
/** Each monster type has its own non-empty Grimoire spell name, shown on the card. */
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { EntityType } from "../../adapter.ts";
import type { EntityTarget } from "../../spells/entityIndex.ts";
import { MonsterCard } from "../MonsterCard.tsx";
import { SPELL_NAME } from "../spellNames.ts";
afterEach(cleanup);
const NEW_TYPES: readonly EntityType[] = ["MIMIC", "SILENT_WRAITH", "HOISTED_REVENANT"];
const SPELL = { splices: [{ filePath: "a.ts", startIndex: 0, endIndex: 1, replacement: "", description: "fix" }] };
const target = (type: EntityType): EntityTarget => ({
  room: {
    id: "r", functionName: "f", filePath: "a.ts", size: "SMALL", cyclomaticComplexity: 1,
    isCircularDep: false, entities: [], corridorIds: [],
  },
  entity: { entityId: "e", findingId: "f", type, severity: "LOW", title: "t", description: "d", suggestedSpell: SPELL },
});
describe("SPELL_NAME", () => {
  it("gives every monster type a distinct non-empty name", () => {
    const names = Object.values(SPELL_NAME);
    expect(names.every((n) => n.trim().length > 0)).toBe(true);
    expect(new Set(names).size).toBe(names.length);
  });
  it.each(NEW_TYPES)("shows the %s spell name on the monster card", (type) => {
    render(<MonsterCard target={target(type)} visual="ALIVE" />);
    expect(screen.getByText(`Spell: ${SPELL_NAME[type]}`)).toBeTruthy();
  });
});
